import { ApiPropertyOptional, ApiProperty } from '@nestjs/swagger';
import { QuickLogCategory } from '@prisma/client';
import { IsEnum, IsISO8601, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class CreateQuickLogDto {
  @ApiProperty({ enum: QuickLogCategory })
  @IsEnum(QuickLogCategory)
  category!: QuickLogCategory;

  @ApiProperty({
    example: 'Covered ears and left the room when the fire alarm tested.',
    minLength: 1,
    maxLength: 2000,
  })
  @IsString()
  @MinLength(1)
  @MaxLength(2000)
  note!: string;

  @ApiPropertyOptional({
    type: String,
    format: 'date-time',
    description: 'When the observation happened. Defaults to now.',
  })
  @IsOptional()
  @IsISO8601()
  occurredAt?: string;
}
