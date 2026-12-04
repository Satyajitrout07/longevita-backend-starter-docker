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
  id!: string;

  @ApiProperty({ example: 'Advanced Lipid & ApoB Panel' })
  @IsString()
  name!: string;

  @ApiProperty({ example: 'heart-health' })
  @IsString()
  categoryId!: string;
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

  @ApiPropertyOptional({ example: 95 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  placeholderEstimate?: number;

  @ApiPropertyOptional({ example: 'Prefer morning visit before 10 AM' })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({ example: '2026-11-29T08:00:00.000Z' })
  @IsOptional()
  @IsString()
  createdAt?: string;
}
