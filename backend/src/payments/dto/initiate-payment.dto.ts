import { IsIn, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class InitiatePaymentDto {
  @IsNumber()
  orderId: number;

  @IsNumber()
  @Min(0.01)
  amount: number;

  @IsString()
  currency: string;

  @IsString()
  guestToken: string;

  @IsIn(['FULL', 'ITEMIZED', 'PROPORTIONAL'])
  splitType: 'FULL' | 'ITEMIZED' | 'PROPORTIONAL';

  @IsIn(['CARD', 'WALLET', 'COUNTER'])
  paymentMethod: 'CARD' | 'WALLET' | 'COUNTER';

  @IsString()
  @IsOptional()
  guestNickname?: string;

  @IsString()
  @IsOptional()
  tableNumber?: string;
}
