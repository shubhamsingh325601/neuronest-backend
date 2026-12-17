import { ApiProperty } from '@nestjs/swagger';

/** One goal's time-to-support, in days from its earliest linked observation to its creation. */
export class TtsReportGoalDto {
  @ApiProperty()
  goalId!: string;

  @ApiProperty()
  childId!: string;

  @ApiProperty()
  title!: string;

  @ApiProperty()
  daysFromObservationToGoal!: number;
}

/**
 * Time-to-Support report (NeuroNestle M3.2 — NEURONESTLE_PLAN.md §6): how long it takes a
 * school to turn a logged observation into a Pattern-to-Plan goal, school-wide. Only goals
 * with at least one linked `GoalObservation` can be measured; `unmeasurableGoalCount` counts
 * the rest (created without a linked observation) so the average isn't silently skewed.
 */
export class TtsReportDto {
  @ApiProperty()
  schoolId!: string;

  @ApiProperty({ type: String, format: 'date-time' })
  generatedAt!: Date;

  @ApiProperty({ type: Number, nullable: true, description: 'Average days from observation to goal; null if no goal is measurable yet.' })
  averageDays!: number | null;

  @ApiProperty({ type: Number, nullable: true })
  medianDays!: number | null;

  @ApiProperty()
  unmeasurableGoalCount!: number;

  @ApiProperty({ type: TtsReportGoalDto, isArray: true })
  goals!: TtsReportGoalDto[];
}
