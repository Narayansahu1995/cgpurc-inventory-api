import {
  IsInt,
  IsString,
  IsNumber,
  IsOptional,
  IsEnum,
} from 'class-validator';
import { SalaryStatus } from '../entities/salary.entity';

export class CreateSalaryDto {
  @IsInt()
  employee_id: number = 0;

  @IsString()
  month: string = '';

  @IsInt()
  year: number = 2026;

  // Earnings
  @IsNumber()
  basic: number = 0;

  @IsNumber()
  da: number = 0;

  @IsNumber()
  cca: number = 0;

  @IsNumber()
  hra: number = 0;

  @IsNumber()
  cps_employer_share: number = 0;

  @IsOptional()
  @IsNumber()
  da_rate?: number;

  @IsOptional()
  @IsString()
  hra_label?: string;

  // Deductions
  @IsNumber()
  tds: number = 0;

  @IsNumber()
  pli_advance: number = 0;

  @IsNumber()
  pli_service_tax: number = 0;

  @IsOptional()
  @IsNumber()
  vehicle_charge?: number;

  @IsNumber()
  cps_employer_deduction: number = 0;

  @IsNumber()
  cps_employee_deduction: number = 0;

  @IsOptional()
  @IsEnum(SalaryStatus)
  status?: SalaryStatus;

  @IsOptional()
  @IsString()
  remarks?: string;
}
