import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
} from 'typeorm';

import { Category } from '../../categories/entities/category.entity';
import { SubCategory } from '../../sub-category/entities/sub-category.entity';

@Entity('items')
export class Item {

  @PrimaryGeneratedColumn()
  id: number | undefined;

  @Column({ type: 'int', name: 'category_id', nullable: false })
  category_id: number | undefined;

  @Column({ type: 'int', name: 'sub_category_id', nullable: false })
  sub_category_id: number | undefined;

  @Column({ type: 'varchar', length: 255 })
  item_name: string | undefined;


  @Column({ type: 'varchar', length: 100, nullable: true })
  unit: string | undefined;

  @Column({ type: 'int', default: 0 })
  current_stock: number | undefined;

  @Column({ type: 'int', default: 0 })
  minimum_stock: number | undefined;

  @Column({ type: 'text', nullable: true })
  description: string | undefined;

  @Column({ type: 'varchar', length: 50, nullable: true, default: 'permanent' })
  asset_type: string | undefined;

  @ManyToOne(
    () => Category,
    (category) => category.items,
  )
  @JoinColumn({
    name: 'category_id',
  })
  category: Category | undefined;

  @ManyToOne(
    () => SubCategory,
    (sub) => sub.items,
  )
  @JoinColumn({
    name: 'sub_category_id',
  })
  subCategory: SubCategory | undefined;
}

