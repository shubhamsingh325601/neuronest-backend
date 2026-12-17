import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AdhdFeedbackResponse } from '@prisma/client';
import { IsEnum, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class CreateAdhdFeedbackDto {
  @ApiProperty({ example: '10mg morning dose, increased from 5mg', minLength: 1, maxLength: 300 })
  @IsString()
  @MinLength(1)
  @MaxLength(300)
  doseDescription!: string;

  @ApiProperty({ enum: AdhdFeedbackResponse })
  @IsEnum(AdhdFeedbackResponse)
  response!: AdhdFeedbackResponse;

  @ApiPropertyOptional({ maxLength: 2000 })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;
}
