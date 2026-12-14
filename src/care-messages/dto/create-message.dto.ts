import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsUUID, MaxLength, MinLength } from 'class-validator';

export class CreateMessageDto {
  @ApiProperty({ example: '3f1c0b4e-8a2d-4c11-9b7e-1d2a6f0c9e44' })
  @IsUUID()
  userId!: string;

  @ApiProperty({ example: 'Your lipid panel is ready to review.' })
  @IsString()
  @MinLength(1)
  @MaxLength(2000)
  body!: string;
}
