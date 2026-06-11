import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
} from 'typeorm';

// import { Item } from '../../items/entities/item.entity';
import { IssueTransaction } from './issue-transaction.entity';
import { Item } from 'src/item/entities/item.entity';

@Entity('issue_items')
export class IssueItem {

  @PrimaryGeneratedColumn()
  id: number | undefined;

  @Column({type: 'int'})
  transaction_id: number | undefined;

  @Column({type: 'int'})
  item_id: number | undefined;

  @Column({type: 'int'})
  quantity: number | undefined;

  @Column({
    type: 'int',
    default: 0,
  })
  returned_quantity: number | undefined;

  @ManyToOne(
    () => IssueTransaction,
    (transaction) => transaction.items,
  )
  @JoinColumn({
    name: 'transaction_id',
  })
  transaction: IssueTransaction | undefined;

  @ManyToOne(() => Item)
  @JoinColumn({
    name: 'item_id',
  })
  item: Item | undefined;
}

export { IssueTransaction };
