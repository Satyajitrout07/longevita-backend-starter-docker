import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';
import { BIOMARKER_METRICS, BiomarkerMetricName } from '../biomarker.metrics';

export class ListBiomarkerReadingsDto {
  @ApiPropertyOptional({
    enum: BIOMARKER_METRICS,
    description: 'Return only readings of this metric',
  })
  @IsOptional()
  @IsIn(BIOMARKER_METRICS)
  metric?: BiomarkerMetricName;

  @ApiPropertyOptional({
    example: 20,
    default: 20,
    minimum: 1,
    maximum: 100,
    description: 'Maximum number of readings to return, newest first',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}
