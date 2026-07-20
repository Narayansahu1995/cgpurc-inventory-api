import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Body,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  Res,
  ParseIntPipe,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { BillService } from './bill.service';
import { Response } from 'express';
import * as path from 'path';
import * as fs from 'fs';

// Ensure upload directory exists
const uploadDir = path.resolve(process.cwd(), 'uploads', 'bills');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

@Controller(['bills', 'api/bills'])
export class BillController {
  constructor(private readonly billService: BillService) {}

  @Post('upload')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: (req, file, cb) => {
          cb(null, uploadDir);
        },
        filename: (req, file, cb) => {
          const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
          const ext = path.extname(file.originalname) || '.pdf';
          cb(null, `bill-${uniqueSuffix}${ext}`);
        },
      }),
      fileFilter: (req, file, cb) => {
        if (file.mimetype === 'application/pdf' || file.originalname.toLowerCase().endsWith('.pdf')) {
          cb(null, true);
        } else {
          cb(new BadRequestException('Only PDF files are allowed for bill upload.'), false);
        }
      },
      limits: {
        fileSize: 15 * 1024 * 1024, // 15MB limit
      },
    }),
  )
  async uploadBill(
    @Body('invoice_no') invoiceNo: string,
    @UploadedFile() file: any,
  ) {
    if (!invoiceNo || !invoiceNo.trim()) {
      throw new BadRequestException('Parameter "invoice_no" is required.');
    }
    if (!file) {
      throw new BadRequestException('Parameter "file" (PDF document) is required.');
    }

    return this.billService.create(invoiceNo, file);
  }

  @Get()
  async findAll() {
    return this.billService.findAll();
  }

  @Get(':id')
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.billService.findOne(id);
  }

  @Get(':id/file')
  async downloadFile(
    @Param('id', ParseIntPipe) id: number,
    @Res() res: any,
  ) {
    const bill = await this.billService.findOne(id);
    if (!bill.file_path) {
      throw new BadRequestException('File path not found for this bill.');
    }

    const fullPath = path.resolve(process.cwd(), bill.file_path);
    if (!fs.existsSync(fullPath)) {
      throw new BadRequestException('File does not exist on disk.');
    }

    res.setHeader('Content-Type', bill.mime_type || 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `inline; filename="${bill.original_filename || 'bill.pdf'}"`,
    );
    return res.sendFile(fullPath);
  }

  @Delete(':id')
  async remove(@Param('id', ParseIntPipe) id: number) {
    return this.billService.remove(id);
  }
}
