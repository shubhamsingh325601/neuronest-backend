import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class ListStrategiesQueryDto {
  @ApiPropertyOptional({ example: 'transitions' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  situationTag?: string;
}
