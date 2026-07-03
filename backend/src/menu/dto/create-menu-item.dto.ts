import {
  IsArray,
  IsBoolean,
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

const MENU_CATEGORIES = [
  'MAIN_COURSE',
  'FAST_FOOD',
  'APPETIZERS',
  'DESSERTS',
  'DRINKS',
] as const;

export class CreateMenuItemDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsNumber()
  @Min(0)
  @Type(() => Number)
  price: number;

  @IsString()
  @IsIn(MENU_CATEGORIES)
  category: string;

  @IsNumber()
  @Min(1)
  @Type(() => Number)
  estimatedPrepTime: number;

  @IsString()
  @IsOptional()
  imageUrl?: string;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  aiTags?: string[];

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  timeSlots?: string[];

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  weatherTags?: string[];

  @IsBoolean()
  @IsOptional()
  isAvailable?: boolean;
}
