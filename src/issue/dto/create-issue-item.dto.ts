import {
  IsInt,
  IsNotEmpty,
  Min,
} from 'class-validator';

export class CreateIssueItemDto {

  @IsInt()
  item_id: number | undefined;

  @IsInt()
  @Min(1)
  quantity: number | undefined;
  returned_quantity: number | undefined;
  id: any;
}