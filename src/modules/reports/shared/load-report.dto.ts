import { ApiProperty } from '@nestjs/swagger';

/** One teacher's current support load. */
export class LoadReportRowDto {
  @ApiProperty()
  teacherId!: string;

  @ApiProperty()
  teacherName!: string;

  @ApiProperty()
  assignedChildCount!: number;

  @ApiProperty({ description: 'ACTIVE goals across this teacher\'s assigned children.' })
  activeGoalCount!: number;

  @ApiProperty({ description: 'Reviews not yet completed across this teacher\'s assigned children.' })
  pendingReviewCount!: number;

  @ApiProperty({ description: "Quick logs across this teacher's assigned children in the last 14 days." })
  recentQuickLogCount!: number;
}

/**
 * Classroom load audit (NeuroNestle M3.2 — NEURONESTLE_PLAN.md §6): how much support work is
 * currently on each teacher — assigned children, active goals, pending reviews, and recent
 * logging activity, as a proxy for monitoring load. `GET /v1/reports/load` returns the
 * caller's own row only (TEACHER_TA); `GET /v1/schools/{schoolId}/reports/load` returns
 * every teacher at the school (SENCO_ADMIN/PRACTICE_LEAD).
 */
export class LoadReportDto {
  @ApiProperty({ type: String, nullable: true })
  schoolId!: string | null;

  @ApiProperty({ type: String, format: 'date-time' })
  generatedAt!: Date;

  @ApiProperty({ type: LoadReportRowDto, isArray: true })
  rows!: LoadReportRowDto[];
}
