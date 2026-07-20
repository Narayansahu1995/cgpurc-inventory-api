import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateIssueTransactionDto } from './dto/create-issue-transaction.dto';
import { UpdateIssueTransactionDto } from './dto/update-issue.dto';
import { IssueItem } from './entities/issue-item.entity';
import { IssueTransaction } from './entities/issue-transaction.entity';
import { Item } from '../item/entities/item.entity';
import { IssueStatus } from './enums/issue-status.enum';
import { Repository, In } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { Requisition, RequisitionStatus } from '../requisition/entities/requisition.entity';

@Injectable()
export class IssueService {
  constructor(
    @InjectRepository(IssueTransaction)
    private transactionRepository: Repository<IssueTransaction>,
    @InjectRepository(IssueItem)
    private itemRepository: Repository<IssueItem>,
    @InjectRepository(Item)
    private inventoryItemRepository: Repository<Item>,
  ) {}

  async create(createIssueDto: CreateIssueTransactionDto, issuedBy?: number) {
    const { items, ...transactionData } = createIssueDto;

    const itemIds = items?.map((item) => item.item_id) ?? [];

    if (itemIds.length > 0) {
      const existingItems = await this.inventoryItemRepository.find({
        where: { id: In(itemIds) },
      });

      const existingIds = existingItems.map((item) => item.id);
      const missingIds = itemIds.filter((id) => !existingIds.includes(id));

      if (missingIds.length > 0) {
        throw new NotFoundException(`Item(s) not found: ${missingIds.join(', ')}`);
      }
    }

    return await this.transactionRepository.manager.transaction(async (manager) => {
      const transaction = manager.create(IssueTransaction, {
        ...transactionData,
        issued_by: createIssueDto.issued_by ?? issuedBy,
      });
      const savedTransaction = await manager.save(transaction);

      if (items && items.length > 0) {
        const issueItems = items.map((item) =>
          manager.create(IssueItem, {
            ...item,
            transaction_id: savedTransaction.id,
          }),
        );

        await manager.save(issueItems);

        for (const item of items) {
          const itemId = item.item_id;
          const quantity = item.quantity ?? 0;

          if (savedTransaction.status === IssueStatus.RETURN) {
            await manager.increment(Item, { id: itemId }, 'current_stock', quantity);
          } else {
            const dbItem = await manager.findOne(Item, { where: { id: itemId } });
            if (!dbItem) {
              throw new NotFoundException(`Item with id ${itemId} not found`);
            }
            if ((dbItem.current_stock ?? 0) < quantity) {
              throw new Error(`Insufficient stock for item "${dbItem.item_name}". Available: ${dbItem.current_stock}, Requested: ${quantity}`);
            }
            await manager.decrement(Item, { id: itemId }, 'current_stock', quantity);
          }
        }
      }

      if (createIssueDto.requisition_id) {
        await manager.update(
          Requisition,
          { id: createIssueDto.requisition_id },
          { status: RequisitionStatus.ISSUED },
        );
      }

      return { ...savedTransaction, items };
    });
  }

  findAll(search?: string) {
    if (search) {
      const searchPattern = `%${search}%`;
      return this.transactionRepository.createQueryBuilder('transaction')
        .leftJoinAndSelect('transaction.employee', 'employee')
        .leftJoinAndSelect('transaction.issuer', 'issuer')
        .leftJoinAndSelect('transaction.items', 'items')
        .leftJoinAndSelect('items.item', 'item')
        .where('employee.name LIKE :search', { search: searchPattern })
        .orWhere('employee.employee_code LIKE :search', { search: searchPattern })
        .orWhere('item.item_name LIKE :search', { search: searchPattern })
        .orderBy('transaction.id', 'DESC')
        .getMany();
    }
    return this.transactionRepository.find({
      relations: { employee: true, issuer: true, items: { item: true } },
      order: { id: 'DESC' },
    });
  }

  findOne(id: number) {
    return this.transactionRepository.findOne({
      where: { id },
      relations: { employee: true, issuer: true, items: { item: true } },
    });
  }

  async update(id: number, updateIssueDto: UpdateIssueTransactionDto) {
    const { items, ...transactionData } = updateIssueDto;

    return await this.transactionRepository.manager.transaction(async (manager) => {
      if (Object.keys(transactionData).length > 0) {
        await manager.update(IssueTransaction, { id }, transactionData);
      }

      if (items && items.length > 0) {
        for (const updateItem of items) {
          const issueItem = await manager.findOne(IssueItem, {
            where: { id: updateItem.id },
          });

          if (!issueItem) {
            throw new NotFoundException(`Issue item with id ${updateItem.id} not found`);
          }

          const previousReturnedQuantity = issueItem.returned_quantity ?? 0;
          const newReturnedQuantity = updateItem.returned_quantity ?? 0;
          const quantityDifference = newReturnedQuantity - previousReturnedQuantity;

          if (newReturnedQuantity > (issueItem.quantity ?? 0)) {
            throw new Error(`Cannot return more than the issued quantity of ${issueItem.quantity}`);
          }

          if (updateItem.returned_quantity !== undefined) {
            await manager.update(IssueItem, { id: updateItem.id }, {
              returned_quantity: newReturnedQuantity,
            });
          }

          if (quantityDifference !== 0) {
            await manager.increment(
              Item,
              { id: issueItem.item_id },
              'current_stock',
              quantityDifference,
            );
          }
        }
      }

      return this.findOne(id);
    });
  }

  remove(id: number) {
    return this.transactionRepository.delete(id);
  }
}
