import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsDateString,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Validate,
  ValidationArguments,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';
import {
  BIOMARKER_METRICS,
  BiomarkerMetricName,
  biomarkerReadingError,
} from '../biomarker.metrics';

@ValidatorConstraint({ name: 'biomarkerReading', async: false })
export class BiomarkerReadingConstraint implements ValidatorConstraintInterface {
  validate(_value: unknown, args: ValidationArguments): boolean {
    return biomarkerReadingError(args.object as CreateBiomarkerReadingDto) == null;
  }

  defaultMessage(args: ValidationArguments): string {
    return (
      biomarkerReadingError(args.object as CreateBiomarkerReadingDto) ??
      'Invalid biomarker reading'
    );
  }
}

export class CreateBiomarkerReadingDto {
  @ApiProperty({
    enum: BIOMARKER_METRICS,
    example: 'WEIGHT',
    description: 'Health metric being recorded',
  })
  @IsIn(BIOMARKER_METRICS)
  @Validate(BiomarkerReadingConstraint)
  metric!: BiomarkerMetricName;

  @ApiProperty({
    example: 72.5,
    description: 'Primary value. For blood pressure this is systolic pressure.',
  })
  @Type(() => Number)
  @IsNumber()
  value!: number;

  @ApiPropertyOptional({
    example: 80,
    description: 'Diastolic pressure. Required only for BLOOD_PRESSURE.',
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  valueSecondary?: number;

  @ApiProperty({
    example: 'kg',
    description: 'Unit must match the metric: kg, bpm, mg/dL, mmHg, or C',
  })
  @IsString()
  unit!: string;

  @ApiPropertyOptional({
    example: '2026-12-06T10:30:00.000Z',
    description: 'When the reading was taken. Defaults to the current time.',
  })
  @IsOptional()
  @IsDateString()
  recordedAt?: string;

  @ApiPropertyOptional({ example: 'Morning reading', maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}
