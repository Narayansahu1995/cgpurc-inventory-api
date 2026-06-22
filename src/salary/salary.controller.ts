import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Req,
  ForbiddenException,
} from '@nestjs/common';
import { SalaryService } from './salary.service';
import { CreateSalaryDto } from './dto/create-salary.dto';
import { UpdateSalaryDto } from './dto/update-salary.dto';
import { AuthGuard } from '../auth/guards/auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@Controller('salary')
@UseGuards(AuthGuard, RolesGuard)
export class SalaryController {
  constructor(private readonly salaryService: SalaryService) {}

  @Post()
  @Roles('admin', 'accountant assistant')
  create(@Body() createSalaryDto: CreateSalaryDto) {
    return this.salaryService.create(createSalaryDto);
  }

  @Get()
  @Roles('admin', 'accountant assistant', 'employee')
  findAll(@Req() req: any) {
    const user = {
      id: req.user.sub,
      role: req.user.role,
    };
    return this.salaryService.findAll(user);
  }

  @Get(':id')
  @Roles('admin', 'accountant assistant', 'employee')
  async findOne(@Param('id') id: string, @Req() req: any) {
    const salary = await this.salaryService.findOne(+id);
    
    const userRole = req.user.role.toLowerCase();
    const userId = req.user.sub;
    
    if (userRole === 'employee' && salary.employee_id !== userId) {
      throw new ForbiddenException('Access denied. You can only view your own salary slips.');
    }
    
    return salary;
  }

  @Patch(':id')
  @Roles('admin', 'accountant assistant')
  update(
    @Param('id') id: string,
    @Body() updateSalaryDto: UpdateSalaryDto,
  ) {
    return this.salaryService.update(+id, updateSalaryDto);
  }

  @Delete(':id')
  @Roles('admin', 'accountant assistant')
  remove(@Param('id') id: string) {
    return this.salaryService.remove(+id);
  }
}
