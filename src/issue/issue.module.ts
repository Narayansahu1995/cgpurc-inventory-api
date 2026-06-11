import { Module } from '@nestjs/common';
import { IssueService } from './issue.service';
import { IssueController } from './issue.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { IssueItem } from './entities/issue-item.entity';
import { IssueTransaction } from './entities/issue-transaction.entity';
import { Item } from '../item/entities/item.entity';

@Module({
  controllers: [IssueController],
  providers: [IssueService],
  imports: [TypeOrmModule.forFeature([IssueTransaction, IssueItem, Item])],
})
export class IssueModule {}
