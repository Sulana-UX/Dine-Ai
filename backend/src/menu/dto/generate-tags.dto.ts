import { IsIn, IsNotEmpty, IsOptional, IsString } from 'class-validator';

const MENU_CATEGORIES = [
  'MAIN_COURSE',
  'FAST_FOOD',
  'APPETIZERS',
  'DESSERTS',
  'DRINKS',
] as const;

export class GenerateTagsDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
  @IsNotEmpty()
  description: string;

  @IsString()
  @IsIn(MENU_CATEGORIES)
  category: string;
}
