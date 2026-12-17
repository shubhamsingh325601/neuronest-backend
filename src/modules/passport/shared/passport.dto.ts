import { ApiProperty } from '@nestjs/swagger';
import { GoalDto } from '@modules/goals/shared/goal.dto';
import { QuickLogDto } from '@modules/quick-logs/shared/quick-log.dto';
import { ReviewDto } from '@modules/reviews/shared/review.dto';

/** Which consent-matrix categories are currently shared with the school for this child. */
export class PassportSharingDto {
  @ApiProperty()
  passport!: boolean;

  @ApiProperty()
  quickLogs!: boolean;

  @ApiProperty()
  goals!: boolean;

  @ApiProperty()
  reviews!: boolean;
}

/**
 * The Child Passport (NeuroNestle M2.3 — NEURONESTLE_PLAN.md §6): a one-page aggregate of a
 * child's quick logs, goals and reviews. For the child's own parent (and PLATFORM_ADMIN) every
 * section is always included. For a school-side role, each section is included only if the
 * matching `ChildConsentGrant` category is currently granted — `sharing` tells the caller which
 * sections were withheld rather than silently returning less data.
 */
export class PassportDto {
  @ApiProperty()
  childId!: string;

  @ApiProperty()
  childName!: string;

  @ApiProperty({ type: String, nullable: true })
  preferredName!: string | null;

  @ApiProperty({ type: String, format: 'date' })
  dateOfBirth!: Date;

  @ApiProperty({ type: String, nullable: true, description: "Withheld (null) unless the PASSPORT category is shared." })
  accommodations!: string | null;

  @ApiProperty({ type: QuickLogDto, isArray: true })
  quickLogs!: QuickLogDto[];

  @ApiProperty({ type: GoalDto, isArray: true })
  goals!: GoalDto[];

  @ApiProperty({ type: ReviewDto, isArray: true })
  reviews!: ReviewDto[];

  @ApiProperty({ type: PassportSharingDto })
  sharing!: PassportSharingDto;
}
