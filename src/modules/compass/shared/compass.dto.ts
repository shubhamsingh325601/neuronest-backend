import { ApiProperty } from '@nestjs/swagger';
import { ReviewOutcome } from '@prisma/client';

/** The 4 domains of the Whole-Child Compass (NeuroNestle M3.1 — NEURONESTLE_PLAN.md §6). */
export const COMPASS_DOMAINS = ['BODY', 'MIND', 'SOCIAL', 'BELONGING'] as const;
export type CompassDomain = (typeof COMPASS_DOMAINS)[number];

export const COMPASS_TRENDS = ['IMPROVING', 'STEADY', 'NEEDS_ATTENTION', 'NOT_ENOUGH_DATA'] as const;
export type CompassTrend = (typeof COMPASS_TRENDS)[number];

/** One domain's current read. See `computeCompass` for how `score`/`trend` are derived. */
export class CompassDomainDto {
  @ApiProperty({ enum: COMPASS_DOMAINS })
  domain!: CompassDomain;

  @ApiProperty({ minimum: 0, maximum: 100 })
  score!: number;

  @ApiProperty({ enum: COMPASS_TRENDS })
  trend!: CompassTrend;

  @ApiProperty({ description: 'Quick logs mapped to this domain in the last 30 days.' })
  observationCount!: number;

  @ApiProperty({ description: 'ACTIVE goals mapped to this domain.' })
  activeGoalCount!: number;

  @ApiProperty({ enum: ReviewOutcome, nullable: true, description: "This domain's most recently completed review outcome, if any in the last 90 days." })
  recentReviewOutcome!: ReviewOutcome | null;
}

/**
 * The Whole-Child Compass (NeuroNestle M3.1 — NEURONESTLE_PLAN.md §6): a 4-domain
 * (Body/Mind/Social/Belonging) read of a child's quick logs, goals and reviews, computed
 * fresh on every request — no persisted artifact, same as the Evidence Pack.
 */
export class CompassDto {
  @ApiProperty()
  childId!: string;

  @ApiProperty()
  childName!: string;

  @ApiProperty({ type: String, format: 'date-time' })
  generatedAt!: Date;

  @ApiProperty({ type: CompassDomainDto, isArray: true })
  domains!: CompassDomainDto[];

  @ApiProperty({ type: Number, nullable: true, minimum: 0, maximum: 100, description: 'Average of domains with enough data to score; null if none do yet.' })
  overallScore!: number | null;
}
