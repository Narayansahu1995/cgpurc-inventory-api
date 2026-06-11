export class CreateStockDto {
    item_id: number | undefined;
    quantity: number | undefined;
    purchase_price?: number | undefined;
    vendor_name?: string | undefined;
}
