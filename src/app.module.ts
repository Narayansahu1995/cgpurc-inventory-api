import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { APP_GUARD } from '@nestjs/core';
import { CategoriesModule } from './categories/categories.module';
import { SubCategoryModule } from './sub-category/sub-category.module';
import { ItemModule } from './item/item.module';
import { EmployeeModule } from './employee/employee.module';
import { StockModule } from './stock/stock.module';
import { IssueModule } from './issue/issue.module';
import { AuthModule } from './auth/auth.module';
import { RequisitionModule } from './requisition/requisition.module';
import { SalaryModule } from './salary/salary.module';
import { RateLimitGuard } from './auth/guards/rate-limit.guard';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'mysql',
      host: 'localhost',
      port: 3306,
      username: 'root',
      password: '',
      database: 'cgpurc_inventory_db',

      autoLoadEntities: true,
      synchronize: true,
    }),
    CategoriesModule,
    SubCategoryModule,
    ItemModule,
    EmployeeModule,
    StockModule,
    IssueModule,
    AuthModule,
    RequisitionModule,
    SalaryModule,
  ],
  providers: [
    // 🛡️ Global Rate Limiter protecting all REST endpoints!
    {
      provide: APP_GUARD,
      useClass: RateLimitGuard,
    },
  ],
})
export class AppModule { }