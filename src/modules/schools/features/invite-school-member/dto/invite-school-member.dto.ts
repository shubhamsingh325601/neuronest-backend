import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { IsEmail, IsEnum, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { INVITABLE_SCHOOL_ROLES } from '@modules/schools/shared/school-scoped-roles';

export class InviteSchoolMemberDto {
  @ApiProperty({ example: 'Jordan Lee', minLength: 1, maxLength: 120 })
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  name!: string;

  @ApiProperty({ example: 'jordan.lee@example.com' })
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @ApiProperty({ enum: INVITABLE_SCHOOL_ROLES })
  @IsEnum(Role)
  role!: Role;

  @ApiPropertyOptional({
    example: 'https://app.example.com/complete-account-setup',
    description:
      'Frontend page the emailed link opens (API appends ?token=…). Must be on APP_WEB_URL or a CORS_ORIGINS origin, else 400 INVALID_CALLBACK_URL. Ignored when the email already belongs to an existing account (nothing is sent — see the service).',
  })
  @IsOptional()
  @IsString()
  @MaxLength(2048)
  callbackUrl?: string;
}
