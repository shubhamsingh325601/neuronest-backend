import { ApiProperty } from '@nestjs/swagger';
import { GoalObservation } from '@prisma/client';

/** The observation→action link between a Goal and a QuickLog (NeuroNestle M2.1 §6). */
export class GoalObservationDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  goalId!: string;

  @ApiProperty()
  quickLogId!: string;

  @ApiProperty()
  linkedById!: string;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: Date;

  static from(row: GoalObservation): GoalObservationDto {
    return {
      id: row.id,
      goalId: row.goalId,
      quickLogId: row.quickLogId,
      linkedById: row.linkedById,
      createdAt: row.createdAt,
    };
  }
}
