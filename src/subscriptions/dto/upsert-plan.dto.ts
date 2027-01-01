import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  IsArray,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class CreatePlanDto {
  @ApiProperty({ example: 'plus', description: 'Stable short code. Stored in lowercase.' })
  @IsString()
  @MinLength(2)
  @MaxLength(40)
  code: string;

  @ApiProperty({ example: 'Plus' })
  @IsString()
  @MinLength(2)
  @MaxLength(60)
  name: string;

  @ApiProperty({ example: 499 })
  @IsNumber()
  @Min(0)
  priceMonthly: number;

  @ApiProperty({ example: 4999 })
  @IsNumber()
  @Min(0)
  priceAnnual: number;

  @ApiProperty({ example: ['Priority booking', 'Care messages'], type: [String] })
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @MaxLength(160, { each: true })
  features: string[];
}

export class UpdatePlanDto {
  @ApiPropertyOptional({ example: 'Plus' })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(60)
  name?: string;

  @ApiPropertyOptional({ example: 499 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  priceMonthly?: number;

  @ApiPropertyOptional({ example: 4999 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  priceAnnual?: number;

  @ApiPropertyOptional({ example: ['Priority booking'], type: [String] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @MaxLength(160, { each: true })
  features?: string[];
}
