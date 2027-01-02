import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';

function toOptionalBoolean(value: unknown) {
  if (value === undefined || value === null || value === '') return undefined;
  if (value === true || value === 'true') return true;
  if (value === false || value === 'false') return false;
  return value;
}

export class CatalogQueryDto {
  @ApiPropertyOptional({ example: 'heart-health' })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  categoryId?: string;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @Transform(({ value }) => toOptionalBoolean(value))
  @IsBoolean()
  popular?: boolean;

  @ApiPropertyOptional({ example: 'lipid', description: 'Matches test name or description' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  q?: string;
}
