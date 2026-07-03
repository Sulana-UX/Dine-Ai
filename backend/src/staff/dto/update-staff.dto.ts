import { IsBoolean, IsEnum, IsOptional, IsString } from 'class-validator';
import { KitchenSection, Role } from '@prisma/client';

export class UpdateStaffDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsEnum(Role)
  role?: Role;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsEnum(KitchenSection)
  kitchenSection?: KitchenSection;

  @IsOptional()
  @IsBoolean()
  isOnline?: boolean;
}
