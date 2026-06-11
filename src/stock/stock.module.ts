import { Module } from '@nestjs/common';
import { StockService } from './stock.service';
import { StockController } from './stock.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { StockEntry } from './entities/stock.entity';
import { Item } from '../item/entities/item.entity';
import { Category } from '../categories/entities/category.entity';
import { SubCategory } from '../sub-category/entities/sub-category.entity';

@Module({
  controllers: [StockController],
  providers: [StockService],
  imports: [TypeOrmModule.forFeature([StockEntry, Item, Category, SubCategory])],
})
export class StockModule {}
