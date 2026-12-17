import { ApiProperty } from '@nestjs/swagger';
import { Review, ReviewOutcome } from '@prisma/client';

/** One 2-week review instance (NeuroNestle M2.2). `completedAt` null means still pending. */
export class ReviewDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  childId!: string;

  @ApiProperty()
  goalId!: string;

  @ApiProperty({ type: String, format: 'date-time' })
  scheduledFor!: Date;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  completedAt!: Date | null;

  @ApiProperty({ enum: ReviewOutcome, nullable: true })
  outcome!: ReviewOutcome | null;

  @ApiProperty({ type: String, nullable: true })
  notes!: string | null;

  @ApiProperty({ type: String, nullable: true })
  reviewedById!: string | null;

  static from(row: Review): ReviewDto {
    return {
      id: row.id,
      childId: row.childId,
      goalId: row.goalId,
      scheduledFor: row.scheduledFor,
      completedAt: row.completedAt,
      outcome: row.outcome,
      notes: row.notes,
      reviewedById: row.reviewedById,
    };
  }
}
