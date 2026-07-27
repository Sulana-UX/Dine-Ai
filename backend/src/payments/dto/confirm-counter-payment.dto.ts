import { IsNumber, Min } from 'class-validator';

export class ConfirmCounterPaymentDto {
  @IsNumber()
  @Min(0)
  amountTendered: number;
}
