import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Query, Req } from '@nestjs/common';
import { IssueService } from './issue.service';
import { CreateIssueTransactionDto } from './dto/create-issue-transaction.dto';
import { UpdateIssueTransactionDto } from './dto/update-issue.dto';
import { AuthGuard } from '../auth/guards/auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@Controller('issue')
@UseGuards(AuthGuard, RolesGuard)
@Roles('admin', 'store incharge')
export class IssueController {
  constructor(private readonly issueService: IssueService) {}

  @Post()
  create(@Body() createIssueDto: CreateIssueTransactionDto, @Req() req: any) {
    const issuedBy = req.user?.employee_id;
    return this.issueService.create(createIssueDto, issuedBy);
  }

  @Get()
  findAll(@Query('search') search?: string) {
    return this.issueService.findAll(search);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.issueService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateIssueDto: UpdateIssueTransactionDto) {
    return this.issueService.update(+id, updateIssueDto);
  }

  // @Delete(':id')
  // remove(@Param('id') id: string) {
  //   return this.issueService.remove(+id);
  // }
}
