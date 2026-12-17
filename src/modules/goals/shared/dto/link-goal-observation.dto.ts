import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

export class LinkGoalObservationDto {
  @ApiProperty({ description: 'A QuickLog belonging to the same child as the goal.' })
  @IsUUID()
  quickLogId!: string;
}
