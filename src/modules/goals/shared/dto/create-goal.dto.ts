import { ApiPropertyOptional, ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';

export class CreateGoalDto {
  @ApiProperty({ example: 'Leave the classroom calmly during a fire-alarm test', minLength: 1, maxLength: 200 })
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  title!: string;

  @ApiPropertyOptional({ maxLength: 2000 })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @ApiPropertyOptional({ description: 'The Help Now strategy being trialled for this goal, if already chosen.' })
  @IsOptional()
  @IsUUID()
  strategyId?: string;
}
