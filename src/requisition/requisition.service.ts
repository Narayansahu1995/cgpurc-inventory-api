import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Requisition, RequisitionStatus } from './entities/requisition.entity';
import { RequisitionItem } from './entities/requisition-item.entity';
import { CreateRequisitionDto } from './dto/create-requisition.dto';
import { Item } from '../item/entities/item.entity';

@Injectable()
export class RequisitionService {
  constructor(
    @InjectRepository(Requisition)
    private requisitionRepository: Repository<Requisition>,
    @InjectRepository(RequisitionItem)
    private requisitionItemRepository: Repository<RequisitionItem>,
    @InjectRepository(Item)
    private itemRepository: Repository<Item>,
  ) { }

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
      // Create requisition transaction
      const requisition = manager.create(Requisition, {
        ...requisitionData,
        employee_id: createDto.employee_id || userEmployeeId || userId,
        status: RequisitionStatus.PENDING,
      });

      const savedRequisition = await manager.save(requisition);

      // Create requisition items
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

    return this.findOne(savedId);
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

  async updateStatus(id: number, status: RequisitionStatus) {
    const requisition = await this.findOne(id);
    requisition.status = status;
    return this.requisitionRepository.save(requisition);
  }
}
