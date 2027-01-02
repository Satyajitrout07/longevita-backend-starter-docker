import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class SelectedTestItemDto {
  @ApiProperty({ example: 'heart-advanced-lipid' })
  @IsString()
  @MaxLength(80)
  id!: string;

  @ApiPropertyOptional({
    example: 'Advanced Lipid & ApoB Panel',
    description: 'Ignored. The name is taken from the catalog.',
  })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({
    example: 'heart-health',
    description: 'Ignored. The category is taken from the catalog.',
  })
  @IsOptional()
  @IsString()
  categoryId?: string;
}

export class CreateBookingDto {
  @ApiProperty({ type: [SelectedTestItemDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => SelectedTestItemDto)
  tests!: SelectedTestItemDto[];

  @ApiProperty({ example: 'Home Collection' })
  @IsString()
  @MaxLength(60)
  collectionMode!: string;

  @ApiProperty({ example: '15 Dec 2026' })
  @IsString()
  @MaxLength(60)
  preferredDate!: string;

  @ApiPropertyOptional({
    example: '2026-12-15T09:00:00.000Z',
    description: 'Optional ISO timestamp for sorting upcoming appointments',
  })
  @IsOptional()
  @IsDateString()
  scheduledAt?: string;

  @ApiPropertyOptional({
    example: 95,
    description: 'Ignored. The estimate is the sum of catalog prices.',
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  placeholderEstimate?: number;

  @ApiPropertyOptional({ example: 'Prefer morning visit before 10 AM' })
  @IsOptional()
  @IsString()
  notes?: string;
}
