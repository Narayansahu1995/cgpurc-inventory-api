import { IsInt, Min } from 'class-validator';

export class CreateRequisitionItemDto {
  @IsInt()
  item_id: number | undefined;

  @IsInt()
  @Min(1)
  quantity: number | undefined;
}
