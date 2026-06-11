import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Requisition } from './requisition.entity';
import { Item } from '../../item/entities/item.entity';

@Entity('requisition_items')
export class RequisitionItem {
  @PrimaryGeneratedColumn()
  id: number | undefined;

  @Column({ type: 'int', name: 'requisition_id', nullable: false })
  requisition_id: number | undefined;

  @Column({ type: 'int', name: 'item_id', nullable: false })
  item_id: number | undefined;

  @Column({ type: 'int', nullable: false })
  quantity: number | undefined;

  @ManyToOne(() => Requisition, (requisition) => requisition.items, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'requisition_id' })
  requisition: Requisition | undefined;

  @ManyToOne(() => Item)
  @JoinColumn({ name: 'item_id' })
  item: Item | undefined;
}
