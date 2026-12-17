import { ApiPropertyOptional, ApiProperty } from '@nestjs/swagger';
import { ReviewOutcome } from '@prisma/client';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';

export class CompleteReviewDto {
  @ApiProperty({ enum: ReviewOutcome })
  @IsEnum(ReviewOutcome)
  outcome!: ReviewOutcome;

  @ApiPropertyOptional({ maxLength: 2000 })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;
}
