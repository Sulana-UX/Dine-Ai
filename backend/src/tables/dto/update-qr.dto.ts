import { IsOptional, IsString } from 'class-validator';

export class UpdateQrDto {
  @IsString()
  @IsOptional()
  qrCodeUrl?: string;
}
