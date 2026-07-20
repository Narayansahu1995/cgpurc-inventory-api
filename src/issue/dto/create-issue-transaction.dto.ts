import {
  IsArray,
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  ValidateNested,
} from 'class-validator';

import { Type } from 'class-transformer';
import { CreateIssueItemDto } from './create-issue-item.dto';
import { IssueStatus } from '../enums/issue-status.enum';


export class CreateIssueTransactionDto {

  @IsInt()
  employee_id: number | undefined;

  @IsOptional()
  @IsInt()
  issued_by?: number;

  @IsOptional()
  @IsInt()
  requisition_id?: number;

  @IsDateString()
  issue_date: Date | undefined;

  @IsEnum(IssueStatus)
  status: IssueStatus | undefined;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateIssueItemDto)
  items: CreateIssueItemDto[] | undefined;
}