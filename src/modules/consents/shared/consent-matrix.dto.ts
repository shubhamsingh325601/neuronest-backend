import { ApiProperty } from '@nestjs/swagger';
import { ChildConsentGrant, ConsentCategory } from '@prisma/client';

export const CONSENT_MATRIX_STATUSES = ['GRANTED', 'NONE'] as const;
export type ConsentMatrixStatus = (typeof CONSENT_MATRIX_STATUSES)[number];

/**
 * One row of the NeuroNestle "consent matrix" (NEURONESTLE_PLAN.md §M1.3) for a single
 * category. `grantedById` is deliberately not exposed, same as `ConsentRecordDto`.
 */
export class ConsentMatrixEntryDto {
  @ApiProperty({ enum: ConsentCategory })
  category!: ConsentCategory;

  @ApiProperty({ enum: CONSENT_MATRIX_STATUSES })
  status!: ConsentMatrixStatus;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  grantedAt!: Date | null;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  revokedAt!: Date | null;

  /** No `ChildConsentGrant` row exists yet for this category. */
  static none(category: ConsentCategory): ConsentMatrixEntryDto {
    return { category, status: 'NONE', grantedAt: null, revokedAt: null };
  }

  static from(row: ChildConsentGrant): ConsentMatrixEntryDto {
    return {
      category: row.category,
      status: row.revokedAt === null ? 'GRANTED' : 'NONE',
      grantedAt: row.grantedAt,
      revokedAt: row.revokedAt,
    };
  }
}
