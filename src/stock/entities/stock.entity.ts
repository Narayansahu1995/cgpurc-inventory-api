import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';

import { Item } from '../../item/entities/item.entity';

@Entity('stock_entries')
export class StockEntry {

  @PrimaryGeneratedColumn()
  id: number | undefined;

  @Column({type: 'int'})
  item_id: number | undefined;

  @Column({type: 'int'})
  quantity: number | undefined;

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    nullable: true,
  })
  purchase_price: number | undefined;

  @Column({ nullable: true, type: 'varchar', length: 255 })
  vendor_name: string | undefined;

  @Column({ nullable: true, type: 'varchar', length: 100 })
  invoice_number: string | undefined;

  @Column({ nullable: true, type: 'varchar', length: 50 })
  entry_date: string | undefined;

  @CreateDateColumn()
  created_at: Date | undefined;

  @ManyToOne(() => Item)
  @JoinColumn({
    name: 'item_id',
  })
  item: Item | undefined;
}