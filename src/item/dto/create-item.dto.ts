export class CreateItemDto {
    category_id: number | undefined;
    sub_category_id: number | undefined;
    item_name: string | undefined;
    unit: string | undefined;
    current_stock: number | undefined;
    minimum_stock: number | undefined;
    description: string | undefined;
    asset_type?: string | undefined;
}
