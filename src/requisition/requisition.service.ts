import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Requisition, RequisitionStatus } from './entities/requisition.entity';
import { RequisitionItem } from './entities/requisition-item.entity';
import { CreateRequisitionDto } from './dto/create-requisition.dto';
import { Item } from '../item/entities/item.entity';
import { EmployeeService } from '../employee/employee.service';
import { MailService } from '../mail/mail.service';

// Roles that approve requisitions
const APPROVER_ROLES = ['admin', 'store incharge'];

@Injectable()
export class RequisitionService {
  constructor(
    @InjectRepository(Requisition)
    private requisitionRepository: Repository<Requisition>,
    @InjectRepository(RequisitionItem)
    private requisitionItemRepository: Repository<RequisitionItem>,
    @InjectRepository(Item)
    private itemRepository: Repository<Item>,
    private readonly employeeService: EmployeeService,
    private readonly mailService: MailService,
  ) {}

  async create(createDto: CreateRequisitionDto, userId: number, userRole: string, userEmployeeId?: number | null) {
    const { items, ...requisitionData } = createDto;

    if (!items || items.length === 0) {
      throw new BadRequestException('Requisition must contain at least one item.');
    }

    const itemIds = items.map((it) => it.item_id as number);

    // Verify all requested items exist
    const existingItems = await this.itemRepository.find({
      where: { id: In(itemIds) },
    });

    const existingIds = existingItems.map((it) => it.id);
    const missingIds = itemIds.filter((id) => !existingIds.includes(id));

    if (missingIds.length > 0) {
      throw new NotFoundException(`Item(s) not found: ${missingIds.join(', ')}`);
    }

    const savedId = await this.requisitionRepository.manager.transaction(async (manager) => {
      const requisition = manager.create(Requisition, {
        ...requisitionData,
        employee_id: createDto.employee_id || userEmployeeId || userId,
        status: RequisitionStatus.PENDING,
      });

      const savedRequisition = await manager.save(requisition);

      const requisitionItems = items.map((item) =>
        manager.create(RequisitionItem, {
          requisition_id: savedRequisition.id,
          item_id: item.item_id,
          quantity: item.quantity,
        }),
      );

      await manager.save(requisitionItems);

      return savedRequisition.id!;
    });

    const saved = await this.findOne(savedId);

    // ── Email approvers asynchronously ────────────────────────────────────────
    this.notifyApproversOnCreate(saved, existingItems).catch((err) => {
      console.error('[Mail] Async error sending requisition email to approvers:', err);
    });

    return saved;
  }

  // ── Notify all approvers when a new requisition is raised ────────────────────
  private async notifyApproversOnCreate(
    requisition: Requisition,
    itemEntities: Item[],
  ): Promise<void> {
    try {
      const allEmployees = await this.employeeService.findAll();
      const approverEmails = allEmployees
        .filter((emp) => {
          const role = (emp.role ?? '').toLowerCase().trim();
          const email = emp.email?.trim();
          const isApprover = role === 'admin' || role === 'store incharge' || role === 'store_incharge' || role.includes('admin') || role.includes('store');
          return isApprover && email && email.length > 0;
        })
        .map((emp) => emp.email?.trim() as string);

      if (approverEmails.length === 0) {
        console.warn('[Mail] No approvers (admin / store incharge) with valid email addresses found in employee records.');
        return;
      }

      // Build item list from saved requisition items
      const mailItems = (requisition.items ?? []).map((ri) => ({
        name: ri.item?.item_name ?? `Item #${ri.item_id}`,
        quantity: ri.quantity ?? 0,
      }));

      await this.mailService.sendRequisitionRaisedToApprovers(approverEmails, {
        requisitionId: requisition.id!,
        requisitionDate: requisition.requisition_date!,
        requesterName: requisition.employee?.name ?? 'Employee',
        requesterDesignation: requisition.employee?.designation ?? undefined,
        items: mailItems,
      });
    } catch (err) {
      // Non-critical — log and continue
      console.error('[Mail] Failed to notify approvers:', err);
    }
  }

  async findAll(user: { id: number; role: string }) {
    const canSeeAll = ['admin', 'store incharge', 'accountant assistant'].includes(user.role);
    const where = canSeeAll ? {} : { employee_id: user.id };

    return this.requisitionRepository.find({
      where,
      relations: {
        employee: true,
        items: {
          item: true,
        },
      },
      order: {
        id: 'DESC',
      },
    });
  }

  async findOne(id: number) {
    const requisition = await this.requisitionRepository.findOne({
      where: { id },
      relations: {
        employee: true,
        items: {
          item: true,
        },
      },
    });

    if (!requisition) {
      throw new NotFoundException(`Requisition with ID ${id} not found.`);
    }

    return requisition;
  }

  async updateStatus(id: number, status: RequisitionStatus, remarks?: string) {
    const requisition = await this.findOne(id);
    requisition.status = status;
    if (remarks !== undefined) {
      requisition.remarks = remarks;
    }
    const saved = await this.requisitionRepository.save(requisition);

    // ── Email the requester asynchronously ────────────────────────────────────
    this.notifyRequesterOnStatusChange(saved).catch((err) => {
      console.error('[Mail] Async error sending status update email:', err);
    });

    return saved;
  }

  // ── Notify requester when their requisition status changes ───────────────────
  private async notifyRequesterOnStatusChange(requisition: Requisition): Promise<void> {
    try {
      const requesterEmail = requisition.employee?.email?.trim();
      if (!requesterEmail) {
        console.warn(`[Mail] Cannot send email: Requester for Requisition #${requisition.id} (${requisition.employee?.name || 'Unknown'}) has no email address configured.`);
        return;
      }

      const mailItems = (requisition.items ?? []).map((ri) => ({
        name: ri.item?.item_name ?? `Item #${ri.item_id}`,
        quantity: ri.quantity ?? 0,
      }));

      await this.mailService.sendStatusUpdateToRequester(requesterEmail, {
        requisitionId: requisition.id!,
        requisitionDate: requisition.requisition_date!,
        requesterName: requisition.employee?.name ?? 'Employee',
        items: mailItems,
        status: requisition.status,
        remarks: requisition.remarks ?? undefined,
      });
    } catch (err) {
      console.error('[Mail] Failed to notify requester:', err);
    }
  }
}
