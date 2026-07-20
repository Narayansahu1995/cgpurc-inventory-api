import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  OneToMany,
} from 'typeorm';

import { Employee } from '../../employee/entities/employee.entity';
import { IssueItem } from './issue-item.entity';
import { IssueStatus } from '../enums/issue-status.enum';

@Entity('issue_transactions')
export class IssueTransaction {

  @PrimaryGeneratedColumn()
  id: number | undefined;

  @Column({
    type: 'int',
  })
  employee_id: number | undefined;

  @Column({
    type: 'int',
    nullable: true,
  })
  issued_by: number | null | undefined;

  @Column({
    type: 'int',
    nullable: true,
  })
  requisition_id: number | null | undefined;

  @Column({
    type: 'date',
  })
  issue_date: Date | undefined;

  @Column({
    type: 'enum',
    enum: IssueStatus,
    default: IssueStatus.ISSUED,
  })
  status: IssueStatus | undefined;

  @ManyToOne(() => Employee)
  @JoinColumn({
    name: 'employee_id',
  })
  employee: Employee | undefined;

  @ManyToOne(() => Employee)
  @JoinColumn({
    name: 'issued_by',
  })
  issuer: Employee | null | undefined;

  @OneToMany(
    () => IssueItem,
    (item) => item.transaction,
  )
  items: IssueItem[] | undefined;
}