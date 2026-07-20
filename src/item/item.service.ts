import { Injectable } from '@nestjs/common';
import { CreateItemDto } from './dto/create-item.dto';
import { UpdateItemDto } from './dto/update-item.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Item } from './entities/item.entity';
import { Category } from '../categories/entities/category.entity';
import { SubCategory } from '../sub-category/entities/sub-category.entity';

@Injectable()
export class ItemService {
  constructor(
    @InjectRepository(Item)
    private itemRepository: Repository<Item>,
    @InjectRepository(Category)
    private categoryRepository: Repository<Category>,
    @InjectRepository(SubCategory)
    private subCategoryRepository: Repository<SubCategory>,
  ) {}

  async bulkImport(items: any[]): Promise<any> {
    const results = {
      successCount: 0,
      failedCount: 0,
      details: [] as any[],
    };

    for (const itemData of items) {
      try {
        const catName = itemData.category_name?.trim();
        const subCatName = itemData.sub_category_name?.trim();
        const itemName = itemData.item_name?.trim();

        if (!catName || !subCatName || !itemName) {
          throw new Error('Category name, Sub-category name, and Item name are required.');
        }

        // 1. Resolve Category (find or create)
        let category = await this.categoryRepository.findOne({
          where: { name: catName },
        });

        if (!category) {
          category = this.categoryRepository.create({
            name: catName,
            description: `Auto-generated via Excel import of ${itemName}`,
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
            description: `Auto-generated via Excel import of ${itemName}`,
          });
          subCategory = await this.subCategoryRepository.save(subCategory);
        }

        // Normalize asset_type ('permanent' vs 'temporary')
        let rawAssetType = itemData.asset_type ? String(itemData.asset_type).trim().toLowerCase() : '';
        let asset_type = 'permanent';
        if (rawAssetType.includes('temp') || rawAssetType.includes('temprory')) {
          asset_type = 'temporary';
        } else if (rawAssetType.includes('perm')) {
          asset_type = 'permanent';
        }

        // 3. Resolve Item (check duplicates)
        const existingItem = await this.itemRepository.findOne({
          where: {
            category_id: category.id,
            sub_category_id: subCategory.id,
            item_name: itemName,
          },
        });

        if (existingItem) {
          // Aggregate stock if item already exists
          existingItem.current_stock = (existingItem.current_stock || 0) + (Number(itemData.current_stock) || 0);
          if (itemData.unit) existingItem.unit = itemData.unit;
          if (itemData.description) existingItem.description = itemData.description;
          if (itemData.asset_type) existingItem.asset_type = asset_type;
          await this.itemRepository.save(existingItem);
          results.successCount++;
          results.details.push({
            itemName,
            status: 'UPDATED',
            message: 'Item already existed under this subcategory. Aggregated current stock count.',
          });
        } else {
          // Register fresh item
          const newItem = this.itemRepository.create({
            category_id: category.id,
            sub_category_id: subCategory.id,
            item_name: itemName,
            unit: itemData.unit || 'pcs',
            current_stock: Number(itemData.current_stock) || 0,
            minimum_stock: Number(itemData.minimum_stock) || 0,
            description: itemData.description || '',
            asset_type,
          });
          await this.itemRepository.save(newItem);
          results.successCount++;
          results.details.push({
            itemName,
            status: 'CREATED',
            message: 'Successfully registered new inventory item.',
          });
        }
      } catch (err: any) {
        results.failedCount++;
        results.details.push({
          itemName: itemData.item_name || 'Unknown Item',
          status: 'FAILED',
          message: err.message || 'Unknown processing error',
        });
      }
    }

    return results;
  }

  create(createItemDto: CreateItemDto) {
    return this.itemRepository.save(createItemDto);
  }

  findAll() {
    return this.itemRepository.find();
  }

  findOne(id: number) {
    return this.itemRepository.findOne({ where: { id } });
  }

  update(id: number, updateItemDto: UpdateItemDto) {
    return this.itemRepository.update(id, updateItemDto);
  }

  remove(id: number) {
    return this.itemRepository.delete(id);
  }
}
