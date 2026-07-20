import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Employee } from '../../employee/entities/employee.entity';

export enum SalaryStatus {
  PENDING = 'PENDING',
  PAID = 'PAID',
}

@Entity('salaries')
export class Salary {
  @PrimaryGeneratedColumn()
  id: number | undefined;

  @Column({ type: 'int', name: 'employee_id', nullable: false })
  employee_id: number | undefined;

  @ManyToOne(() => Employee, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'employee_id' })
  employee: Employee | undefined;

  @Column({ type: 'varchar', length: 50, nullable: false })
  month: string | undefined; // e.g., "April"

  @Column({ type: 'int', nullable: false })
  year: number | undefined; // e.g., 2024

  // Earnings
  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  basic: number | undefined;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  da: number | undefined;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  cca: number | undefined;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  hra: number | undefined;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0, name: 'cps_employer_share' })
  cps_employer_share: number | undefined;

  // Configuration rates / custom labels
  @Column({ type: 'int', default: 46, name: 'da_rate' })
  da_rate: number | undefined;

  @Column({ type: 'varchar', length: 255, default: 'HRA (10% of 7th Pay)', name: 'hra_label' })
  hra_label: string | undefined;

  // Deductions
  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  tds: number | undefined;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0, name: 'pli_advance' })
  pli_advance: number | undefined;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0, name: 'pli_service_tax' })
  pli_service_tax: number | undefined;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0, name: 'vehicle_charge' })
  vehicle_charge: number | undefined;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0, name: 'cps_employer_deduction' })
  cps_employer_deduction: number | undefined;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0, name: 'cps_employee_deduction' })
  cps_employee_deduction: number | undefined;

  // Calculated Totals
  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0, name: 'gross_earnings' })
  gross_earnings: number | undefined;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0, name: 'total_deductions' })
  total_deductions: number | undefined;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0, name: 'net_payable' })
  net_payable: number | undefined;

  @Column({
    type: 'enum',
    enum: SalaryStatus,
    default: SalaryStatus.PENDING,
  })
  status: SalaryStatus | undefined;

  @Column({ type: 'text', nullable: true })
  remarks: string | undefined;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date | undefined;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date | undefined;
}
