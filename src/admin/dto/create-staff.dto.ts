import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { IsEmail, IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export const STAFF_ROLES = [
  UserRole.DOCTOR,
  UserRole.CLINIC_ADMIN,
  UserRole.SUPER_ADMIN,
] as const;

export class CreateStaffDto {
  @ApiProperty({ example: 'Dr. Ananya Rao' })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  fullName!: string;

  @ApiProperty({ example: 'ananya@clinic.example' })
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @ApiProperty({
    enum: STAFF_ROLES,
    example: UserRole.DOCTOR,
    description: 'Staff role. Public registration stays MEMBER and is not accepted here.',
  })
  @IsIn(STAFF_ROLES)
  role!: UserRole;

  @ApiPropertyOptional({
    minLength: 12,
    example: 'Use-a-strong-password-123',
    description:
      'Optional starting password. When omitted, a temporary password is generated and returned once.',
  })
  @IsOptional()
  @IsString()
  @MinLength(12)
  @MaxLength(72)
  password?: string;
}
