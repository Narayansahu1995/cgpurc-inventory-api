import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  OneToMany,
} from 'typeorm';
import { Employee } from '../../employee/entities/employee.entity';
import { RequisitionItem } from './requisition-item.entity';

export enum RequisitionStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  ISSUED = 'ISSUED',
}

@Entity('requisition_transactions')
export class Requisition {
  @PrimaryGeneratedColumn()
  id: number | undefined;

  @Column({ type: 'int', name: 'employee_id', nullable: true })
  employee_id: number | null | undefined;

  @CreateDateColumn({ type: 'timestamp', name: 'requisition_date' })
  requisition_date: Date | undefined;

  @Column({
    type: 'enum',
    enum: RequisitionStatus,
    default: RequisitionStatus.PENDING,
  })
  status: RequisitionStatus | undefined;

  @Column({ type: 'text', nullable: true })
  remarks: string | undefined;

  @ManyToOne(() => Employee)
  @JoinColumn({ name: 'employee_id' })
  employee: Employee | undefined;

  @OneToMany(() => RequisitionItem, (item) => item.requisition)
  items: RequisitionItem[] | undefined;
}
