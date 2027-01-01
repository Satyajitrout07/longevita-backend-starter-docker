import { ApiPropertyOptional } from '@nestjs/swagger';
import { PlanStatus } from '@prisma/client';
import {
  IsDateString,
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';

export class AdminUpdateSubscriptionDto {
  @ApiPropertyOptional({
    example: 'plus',
    description: 'Plan code. The subscription plan_id and plan_name are both updated from that plan.',
  })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(40)
  planCode?: string;

  @ApiPropertyOptional({ enum: PlanStatus, example: PlanStatus.ACTIVE })
  @IsOptional()
  @IsEnum(PlanStatus)
  status?: PlanStatus;

  @ApiPropertyOptional({
    example: '2027-01-15T00:00:00.000Z',
    nullable: true,
    description: 'Next renewal time. Send null to clear it.',
  })
  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsDateString()
  renewsAt?: string | null;
}
