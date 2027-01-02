import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class VerifyEmailDto {
  @ApiProperty({ description: 'Verification token from the welcome or verification email' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  token!: string;
}
