import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
} from 'typeorm';

@Entity('bills')
export class Bill {
  @PrimaryGeneratedColumn()
  id: number | undefined;

  @Column({ type: 'varchar', length: 100, nullable: false })
  invoice_no: string | undefined;

  @Column({ type: 'varchar', length: 255, nullable: false })
  file_path: string | undefined;

  @Column({ type: 'varchar', length: 255, nullable: false })
  original_filename: string | undefined;

  @Column({ type: 'varchar', length: 100, nullable: true })
  mime_type: string | undefined;

  @Column({ type: 'int', nullable: true })
  file_size: number | undefined;

  @CreateDateColumn()
  created_at: Date | undefined;
}
