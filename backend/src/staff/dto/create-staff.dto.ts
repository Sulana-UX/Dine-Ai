import { IsEmail, IsEnum, IsOptional, IsString } from 'class-validator';
import { KitchenSection, Role } from '@prisma/client';

export class CreateStaffDto {
  @IsString()
  name: string;

  @IsEmail()
  email: string;

  @IsEnum(Role)
  role: Role;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsEnum(KitchenSection)
  kitchenSection?: KitchenSection;
}
