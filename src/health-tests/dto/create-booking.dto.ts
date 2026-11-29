import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsNumber,
  IsOptional,
  IsString,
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
  @ValidateNested({ each: true })
  @Type(() => SelectedTestItemDto)
  tests!: SelectedTestItemDto[];

  @ApiProperty({ example: 'Home Collection' })
  @IsString()
  collectionMode!: string;

  @ApiProperty({ example: '15 Dec 2026' })
  @IsString()
  preferredDate!: string;

  @ApiPropertyOptional({ example: 95 })
  @IsOptional()
  @IsNumber()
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
