import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';

import { Category } from '../../categories/entities/category.entity';
// import { Item } from '../../items/entities/item.entity';

@Entity('sub_categories')
export class SubCategory {

  @PrimaryGeneratedColumn()
  id: number | undefined;

  @Column({type: 'int', name: 'category_id', nullable: false})
  category_id: number | undefined;

  @Column({ type: 'varchar', length: 255 })
  Subcategoryname: string | undefined;

  @Column({
    nullable: true,name: 'description',type: 'varchar',length: 255,
  })
  description: string | undefined;
  items: any;

//   @ManyToOne(
//     () => Category,
//     (category) => category.subCategories,
//     {
//       onDelete: 'CASCADE',
//     },
//   )
//   @JoinColumn({
//     name: 'category_id',
//   })
//   category: Category;

//   @OneToMany(
//     () => Item,
//     (item) => item.subCategory,
//   )
//   items: Item[];
}