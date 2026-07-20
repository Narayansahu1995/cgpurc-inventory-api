import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule, ConfigService } from '@nestjs/config';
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
import { MailModule } from './mail/mail.module';
import { BillModule } from './bill/bill.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),

    TypeOrmModule.forRoot({
      type: 'mysql',
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT),
      username: process.env.DB_USER,
      password: process.env.DB_PASS,
      database: process.env.DB_NAME,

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
    MailModule,
    BillModule,
  ],
  providers: [
    // 🛡️ Global Rate Limiter protecting all REST endpoints!
    {
      provide: APP_GUARD,
      useClass: RateLimitGuard,
    },
  ],
})
export class AppModule {}