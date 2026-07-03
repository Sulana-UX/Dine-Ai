import {
  IsArray,
  IsBoolean,
  IsIn,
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

export class UpdateMenuItemDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsNumber()
  @Min(0)
  @Type(() => Number)
  @IsOptional()
  price?: number;

  @IsString()
  @IsIn(MENU_CATEGORIES)
  @IsOptional()
  category?: string;

  @IsNumber()
  @Min(1)
  @Type(() => Number)
  @IsOptional()
  estimatedPrepTime?: number;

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
