import { ApiProperty } from '@nestjs/swagger';
import { Goal, GoalStatus } from '@prisma/client';

/** A Pattern-to-Plan goal (NeuroNestle M2.1). */
export class GoalDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  childId!: string;

  @ApiProperty({ description: 'The user who created this goal.' })
  createdById!: string;

  @ApiProperty({ type: String, nullable: true, description: 'The Help Now strategy being trialled, if one is chosen yet.' })
  strategyId!: string | null;

  @ApiProperty({ example: 'Leave the classroom calmly during a fire-alarm test' })
  title!: string;

  @ApiProperty({ type: String, nullable: true })
  description!: string | null;

  @ApiProperty({ enum: GoalStatus })
  status!: GoalStatus;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt!: Date;

  static from(row: Goal): GoalDto {
    return {
      id: row.id,
      childId: row.childId,
      createdById: row.createdById,
      strategyId: row.strategyId,
      title: row.title,
      description: row.description,
      status: row.status,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }
}
