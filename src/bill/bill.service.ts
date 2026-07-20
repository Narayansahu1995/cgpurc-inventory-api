import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Bill } from './entities/bill.entity';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class BillService {
  constructor(
    @InjectRepository(Bill)
    private readonly billRepository: Repository<Bill>,
  ) {}

  async create(invoiceNo: string, file: any): Promise<Bill> {
    if (!invoiceNo || !invoiceNo.trim()) {
      throw new BadRequestException('Invoice number parameter is required.');
    }

    if (!file) {
      throw new BadRequestException('PDF file for bill is required.');
    }

    const relativePath = path.join('uploads', 'bills', file.filename).replace(/\\/g, '/');

    const bill = this.billRepository.create({
      invoice_no: invoiceNo.trim(),
      file_path: relativePath,
      original_filename: file.originalname,
      mime_type: file.mimetype,
      file_size: file.size,
    });

    return this.billRepository.save(bill);
  }

  async findAll(): Promise<Bill[]> {
    return this.billRepository.find({
      order: { id: 'DESC' },
    });
  }

  async findOne(id: number): Promise<Bill> {
    const bill = await this.billRepository.findOne({ where: { id } });
    if (!bill) {
      throw new NotFoundException(`Bill with ID #${id} not found.`);
    }
    return bill;
  }

  async remove(id: number): Promise<{ message: string }> {
    const bill = await this.findOne(id);
    
    // Delete file from disk if it exists
    if (bill.file_path) {
      const fullPath = path.resolve(process.cwd(), bill.file_path);
      if (fs.existsSync(fullPath)) {
        try {
          fs.unlinkSync(fullPath);
        } catch (err) {
          console.error(`Failed to delete file at ${fullPath}:`, err);
        }
      }
    }

    await this.billRepository.delete(id);
    return { message: `Bill #${id} and associated file deleted successfully.` };
  }
}
