import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

export class ResetPasswordDto {
  @ApiProperty({ description: 'Password reset token sent to the user' })
  @IsString()
  @IsNotEmpty()
  token!: string;

  @ApiProperty({ example: 'New-strong-password-456' })
  @IsString()
  @MinLength(12)
  @MaxLength(72)
  newPassword!: string;
}
