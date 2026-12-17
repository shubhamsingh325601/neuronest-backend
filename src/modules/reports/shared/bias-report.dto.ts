import { ApiProperty } from '@nestjs/swagger';

/** One `gender` group's support-activity figures. Null/blank `gender` groups as `"Not specified"`. */
export class BiasReportGroupDto {
  @ApiProperty()
  group!: string;

  @ApiProperty()
  childCount!: number;

  @ApiProperty({ description: 'Average quick logs per child in this group, in the last 30 days.' })
  avgQuickLogsPerChild!: number;

  @ApiProperty({ description: 'Average ACTIVE goals per child in this group.' })
  avgActiveGoalsPerChild!: number;

  @ApiProperty({ description: 'Average completed reviews per child in this group.' })
  avgReviewsPerChild!: number;

  @ApiProperty({ enum: ['ABOVE_AVERAGE', 'BELOW_AVERAGE', 'TYPICAL'], description: "This group's combined support-activity rate vs. the school average." })
  flag!: 'ABOVE_AVERAGE' | 'BELOW_AVERAGE' | 'TYPICAL';
}

/**
 * Bias audit report (NeuroNestle M3.2 — NEURONESTLE_PLAN.md §6): groups a school's children
 * by their recorded `gender` and compares each group's support-activity rate (quick logs,
 * active goals, reviews) against the school average, to surface uneven attention across
 * groups. A placeholder heuristic — `gender` is the only demographic field this schema has;
 * swap in a richer grouping once Vanshika defines what "bias" should be measured against.
 */
export class BiasReportDto {
  @ApiProperty()
  schoolId!: string;

  @ApiProperty({ type: String, format: 'date-time' })
  generatedAt!: Date;

  @ApiProperty({ type: BiasReportGroupDto, isArray: true })
  groups!: BiasReportGroupDto[];
}
