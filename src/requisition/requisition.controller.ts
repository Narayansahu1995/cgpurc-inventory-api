import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Req,
  UseGuards,
} from '@nestjs/common';
import { RequisitionService } from './requisition.service';
import { CreateRequisitionDto } from './dto/create-requisition.dto';
import { RequisitionStatus } from './entities/requisition.entity';
import { AuthGuard } from '../auth/guards/auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@Controller('requisition')
@UseGuards(AuthGuard)
export class RequisitionController {
  constructor(private readonly requisitionService: RequisitionService) {}

  @Post()
  create(@Body() createDto: CreateRequisitionDto, @Req() req: any) {
    const userId = req.user.sub;
    const userRole = req.user.role;
    const userEmployeeId = req.user.employee_id;
    return this.requisitionService.create(createDto, userId, userRole, userEmployeeId);
  }

  @Get()
  findAll(@Req() req: any) {
    const user = {
      id: req.user.sub,
      role: req.user.role,
    };
    return this.requisitionService.findAll(user);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.requisitionService.findOne(+id);
  }

  @Patch(':id/status')
  @UseGuards(RolesGuard)
  @Roles('admin', 'store incharge')
  updateStatus(
    @Param('id') id: string,
    @Body('status') status: RequisitionStatus,
    @Body('remarks') remarks?: string,
  ) {
    return this.requisitionService.updateStatus(+id, status, remarks);
  }
}
