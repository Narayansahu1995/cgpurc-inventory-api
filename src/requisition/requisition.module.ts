import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RequisitionService } from './requisition.service';
import { RequisitionController } from './requisition.controller';
import { Requisition } from './entities/requisition.entity';
import { RequisitionItem } from './entities/requisition-item.entity';
import { Item } from '../item/entities/item.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Requisition, RequisitionItem, Item]),
  ],
  controllers: [RequisitionController],
  providers: [RequisitionService],
  exports: [RequisitionService, TypeOrmModule],
})
export class RequisitionModule {}
