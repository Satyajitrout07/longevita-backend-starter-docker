import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsString, MaxLength, MinLength } from 'class-validator';
import { BILLING_PERIODS } from '../plan.util';

export class ChangePlanDto {
  @ApiProperty({
    example: 'plus',
    description: 'Plan code from GET /subscriptions/plans.',
  })
  @IsString()
  @MinLength(2)
  @MaxLength(40)
  planCode: string;

  @ApiProperty({
    example: 'annual',
    enum: BILLING_PERIODS,
    description:
      'monthly renews in one month using price_monthly. annual renews in one year using price_annual.',
  })
  @IsString()
  @IsIn(BILLING_PERIODS)
  billingPeriod: (typeof BILLING_PERIODS)[number];
}
