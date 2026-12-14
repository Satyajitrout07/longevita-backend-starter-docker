import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateReportDto {
  @ApiProperty({ example: 'Lipid panel results' })
  @IsString()
  @MaxLength(160)
  title!: string;

  @ApiProperty({
    example: 'https://files.example.com/reports/lipid.pdf',
    description: 'URL or stored path of the result file',
  })
  @IsString()
  @MaxLength(500)
  fileUrl!: string;

  @ApiPropertyOptional({ example: 'Reviewed by the lab. No critical flags.' })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;
}
