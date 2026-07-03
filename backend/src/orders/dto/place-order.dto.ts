import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  ValidateNested,
} from 'class-validator';

export class OrderLineDto {
  @IsInt()
  @IsPositive()
  menuItemId: number;

  @IsString()
  @IsNotEmpty()
  name: string;

  @IsInt()
  @IsPositive()
  quantity: number;

  @IsNumber()
  @IsPositive()
  unitPrice: number;

  @IsString()
  @IsOptional()
  notes: string | null;

  @IsBoolean()
  @IsOptional()
  isExpress?: boolean;

  @IsString()
  @IsNotEmpty()
  guestToken: string;

  @IsString()
  @IsNotEmpty()
  guestNickname: string;
}

export class PlaceOrderDto {
  @IsString()
  @IsNotEmpty()
  tableNumber: string;

  @IsString()
  @IsNotEmpty()
  guestToken: string;

  @IsString()
  @IsNotEmpty()
  guestNickname: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => OrderLineDto)
  items: OrderLineDto[];

  @IsNumber()
  @IsPositive()
  total: number;

  @IsInt()
  timestamp: number;
}

export class CancelOrderDto {
  @IsInt()
  @IsOptional()
  orderId: number | null;

  @IsString()
  @IsNotEmpty()
  tableNumber: string;

  @IsString()
  @IsNotEmpty()
  guestToken: string;

  @IsInt()
  timestamp: number;
}

export class CancelItemDto {
  @IsInt()
  @IsPositive()
  itemId: number;

  @IsInt()
  @IsPositive()
  orderId: number;

  @IsString()
  @IsNotEmpty()
  guestToken: string;

  @IsString()
  @IsNotEmpty()
  guestNickname: string;

  @IsInt()
  @IsPositive()
  @IsOptional()
  quantity?: number; // how many units to cancel; defaults to 1 on the server
}

export class AddToOrderDto {
  @IsInt()
  @IsPositive()
  orderId: number;

  @IsString()
  @IsNotEmpty()
  guestToken: string;

  @IsString()
  @IsNotEmpty()
  tableNumber: string;

  @IsString()
  @IsNotEmpty()
  guestNickname: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => OrderLineDto)
  items: OrderLineDto[];

  @IsNumber()
  @IsPositive()
  total: number;

  @IsInt()
  timestamp: number;
}
