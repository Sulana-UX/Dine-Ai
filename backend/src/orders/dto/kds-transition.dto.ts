import { IsEnum, IsInt, IsPositive, IsBoolean } from 'class-validator';
import { ItemStatus } from '@prisma/client';

export class JoinKDSDto {
  @IsInt()
  @IsPositive()
  chefId: number;
}

export class TransitionItemDto {
  @IsInt()
  @IsPositive()
  itemId: number;

  @IsEnum(ItemStatus)
  toStatus: ItemStatus;
}

export class SetExpressDto {
  @IsInt()
  @IsPositive()
  itemId: number;

  @IsBoolean()
  isExpress: boolean;
}
