import { Controller, Get, Query } from '@nestjs/common';
import { MailService } from './mail.service';

@Controller('mail')
export class MailController {
  constructor(private readonly mailService: MailService) {}

  @Get('test')
  async testMail(@Query('to') toEmail?: string) {
    const target = toEmail || process.env.GMAIL_USER || 'cgpurc18@gmail.com';
    return this.mailService.testMail(target);
  }
}
