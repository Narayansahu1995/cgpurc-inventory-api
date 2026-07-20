export class CreateStockDto {
    item_id: number | undefined;
    quantity: number | undefined;
    purchase_price?: number | undefined;
    vendor_name?: string | undefined;
    invoice_number?: string | undefined;
    entry_date?: string | undefined;
}
