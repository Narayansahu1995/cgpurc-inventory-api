import { PartialType } from '@nestjs/swagger';
import { CreateIssueTransactionDto } from './create-issue-transaction.dto';

export class UpdateIssueTransactionDto extends PartialType(CreateIssueTransactionDto) {}
