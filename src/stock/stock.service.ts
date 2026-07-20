import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateStockDto } from './dto/create-stock.dto';
import { UpdateStockDto } from './dto/update-stock.dto';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { StockEntry } from './entities/stock.entity';
import { Item } from '../item/entities/item.entity';
import { Category } from '../categories/entities/category.entity';
import { SubCategory } from '../sub-category/entities/sub-category.entity';

@Injectable()
export class StockService {
  constructor(
    @InjectRepository(StockEntry)
    private stockRepository: Repository<StockEntry>,
    @InjectRepository(Item)
    private itemRepository: Repository<Item>,
    @InjectRepository(Category)
    private categoryRepository: Repository<Category>,
    @InjectRepository(SubCategory)
    private subCategoryRepository: Repository<SubCategory>,
  ) {}

  async bulkImport(entries: any[]): Promise<any> {
    const results = {
      successCount: 0,
      failedCount: 0,
      details: [] as any[],
    };

    for (const entryData of entries) {
      try {
        const catName = entryData.category_name?.trim();
        const subCatName = entryData.sub_category_name?.trim();
        const itemName = entryData.item_name?.trim();
        const quantity = Number(entryData.quantity) || 0;
        const purchasePrice = entryData.purchase_price !== undefined ? Number(entryData.purchase_price) : undefined;
        const vendorName = entryData.vendor_name?.trim();
        const invoiceNumber = entryData.invoice_number?.trim();
        const entryDate = entryData.entry_date?.trim() || entryData.date?.trim() || new Date().toISOString().split('T')[0];

        if (!catName || !subCatName || !itemName) {
          throw new Error('Category name, Sub-category name, and Item name are required.');
        }

        if (quantity <= 0) {
          throw new Error('Quantity must be greater than zero.');
        }

        // 1. Resolve Category (find or create)
        let category = await this.categoryRepository.findOne({
          where: { name: catName },
        });

        if (!category) {
          category = this.categoryRepository.create({
            name: catName,
            description: `Auto-generated via stock import of ${itemName}`,
          });
          category = await this.categoryRepository.save(category);
        }

        // 2. Resolve Sub-Category (find or create)
        let subCategory = await this.subCategoryRepository.findOne({
          where: {
            category_id: category.id,
            Subcategoryname: subCatName,
          },
        });

        if (!subCategory) {
          subCategory = this.subCategoryRepository.create({
            category_id: category.id,
            Subcategoryname: subCatName,
            description: `Auto-generated via stock import of ${itemName}`,
          });
          subCategory = await this.subCategoryRepository.save(subCategory);
        }

        // 3. Resolve Item (find or create)
        let item = await this.itemRepository.findOne({
          where: {
            category_id: category.id,
            sub_category_id: subCategory.id,
            item_name: itemName,
          },
        });

        if (!item) {
          // Register fresh item with 0 initial stock since the stock entry will increment it
          item = this.itemRepository.create({
            category_id: category.id,
            sub_category_id: subCategory.id,
            item_name: itemName,
            unit: 'pcs',
            current_stock: 0,
            minimum_stock: 5,
            description: `Auto-created during stock entry import`,
          });
          item = await this.itemRepository.save(item);
        }

        // 4. Create Stock Entry
        const stockEntry = this.stockRepository.create({
          item_id: item.id,
          quantity,
          purchase_price: purchasePrice,
          vendor_name: vendorName || '',
          invoice_number: invoiceNumber || '',
          entry_date: entryDate,
        });
        await this.stockRepository.save(stockEntry);

        // 5. Update Item's current stock
        await this.itemRepository.increment({ id: item.id }, 'current_stock', quantity);

        results.successCount++;
        results.details.push({
          itemName,
          status: 'CREATED',
          message: `Successfully recorded stock addition of +${quantity} units.`,
        });
      } catch (err: any) {
        results.failedCount++;
        results.details.push({
          itemName: entryData.item_name || 'Unknown Item',
          status: 'FAILED',
          message: err.message || 'Unknown processing error',
        });
      }
    }

    return results;
  }

  async create(createStockDto: CreateStockDto) {
    const itemId = createStockDto.item_id ?? (createStockDto as any).itemId;
    const quantity = createStockDto.quantity ?? 0;

    const item = await this.itemRepository.findOne({
      where: { id: itemId },
    });

    if (!item) {
      throw new NotFoundException(`Item with id ${itemId} not found`);
    }

    const stockEntry = this.stockRepository.create({
      item_id: itemId,
      quantity,
      purchase_price: createStockDto.purchase_price,
      vendor_name: createStockDto.vendor_name,
      invoice_number: createStockDto.invoice_number,
      entry_date: createStockDto.entry_date || new Date().toISOString().split('T')[0],
    });

    const savedStockEntry = await this.stockRepository.save(stockEntry);

    if (quantity !== 0) {
      await this.itemRepository.increment({ id: itemId }, 'current_stock', quantity);
    }

    return savedStockEntry;
  }

  findAll() {
    return this.stockRepository.find();
  }

  findOne(id: number) {
    return this.stockRepository.findOne({ where: { id } });
  }

  update(id: number, updateStockDto: UpdateStockDto) {
    return this.stockRepository.update(id, updateStockDto);
  }

  remove(id: number) {
    return this.stockRepository.delete(id);
  }
}
