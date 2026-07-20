import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
} from 'typeorm';

@Entity('employees')
export class Employee {

  @PrimaryGeneratedColumn()
  id: number | undefined;

  @Column({ type: 'varchar', length: 255, nullable: false,
    unique: true,
  })
  employee_code: string | undefined;

  @Column({ type: 'varchar', length: 255, nullable: false })
  name: string | undefined;

  @Column({ type: 'varchar', length: 255, nullable: true })
  department: string | undefined;

  @Column({ type: 'varchar', length: 255, nullable: true })
  designation: string | undefined;

  @Column({ type: 'varchar', length: 255, nullable: true, unique: true })
  mobile: string | undefined;

  @Column({ type: 'varchar', length: 255, nullable: true, unique: true })
  email: string | null | undefined;

  @Column({ type: 'varchar', length: 255, unique: true, nullable: true })
  username: string | null | undefined;

  @Column({ type: 'varchar', length: 255, nullable: true })
  password: string | null | undefined;

  @Column({ type: 'varchar', length: 255, nullable: true })
  salt: string | null | undefined;

  @Column({ type: 'varchar', length: 50, nullable: true })
  role: string | null | undefined;
}