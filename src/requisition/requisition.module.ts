import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RequisitionService } from './requisition.service';
import { RequisitionController } from './requisition.controller';
import { Requisition } from './entities/requisition.entity';
import { RequisitionItem } from './entities/requisition-item.entity';
import { Item } from '../item/entities/item.entity';
import { EmployeeModule } from '../employee/employee.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Requisition, RequisitionItem, Item]),
    EmployeeModule,
  ],
  controllers: [RequisitionController],
  providers: [RequisitionService],
  exports: [RequisitionService, TypeOrmModule],
})
export class RequisitionModule {}

