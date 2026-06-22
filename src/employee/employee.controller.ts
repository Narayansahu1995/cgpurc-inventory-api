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
} from '@nestjs/common';
import { EmployeeService } from './employee.service';
import { CreateEmployeeDto } from './dto/create-employee.dto';
import { UpdateEmployeeDto } from './dto/update-employee.dto';
import { AuthGuard } from '../auth/guards/auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@Controller('employee')
@UseGuards(AuthGuard, RolesGuard)
export class EmployeeController {
  constructor(private readonly employeeService: EmployeeService) {}

  @Post()
  @Roles('admin')
  create(@Body() createEmployeeDto: CreateEmployeeDto, @Req() req: any) {
    const userRole = req.user?.role;
    return this.employeeService.create(createEmployeeDto, userRole);
  }

  @Post('bulk')
  @Roles('admin')
  bulkCreate(@Body() createEmployeeDtos: CreateEmployeeDto[]) {
    return this.employeeService.bulkCreate(createEmployeeDtos);
  }

  @Get()
  @Roles('admin', 'store incharge', 'accountant assistant', 'data entry operator', 'employee')
  findAll() {
    return this.employeeService.findAll();
  }

  @Get(':id')
  @Roles('admin', 'store incharge', 'accountant assistant', 'data entry operator', 'employee')
  findOne(@Param('id') id: string) {
    return this.employeeService.findOne(+id);
  }

  @Patch(':id')
  @Roles('admin')
  update(
    @Param('id') id: string,
    @Body() updateEmployeeDto: UpdateEmployeeDto,
    @Req() req: any,
  ) {
    const userRole = req.user?.role;
    return this.employeeService.update(+id, updateEmployeeDto, userRole);
  }

  @Delete(':id')
  @Roles('admin')
  remove(@Param('id') id: string) {
    return this.employeeService.remove(+id);
  }
}
