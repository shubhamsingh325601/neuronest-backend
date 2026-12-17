import { ConsentCategory } from '@prisma/client';
import { PrismaService } from '@common/prisma/prisma.service';
import { ConsentMatrixEntryDto } from './consent-matrix.dto';

/** Every category the NeuroNestle consent matrix covers (NEURONESTLE_PLAN.md §M1.3). */
export const CONSENT_MATRIX_CATEGORIES: readonly ConsentCategory[] = [
  ConsentCategory.QUICK_LOGS,
  ConsentCategory.STRATEGIES,
  ConsentCategory.GOALS,
  ConsentCategory.REVIEWS,
  ConsentCategory.PASSPORT,
];

/** The full matrix for a child: one entry per category, `NONE` where no grant row exists yet. */
export async function loadConsentMatrix(
  prisma: PrismaService,
  childId: string,
): Promise<ConsentMatrixEntryDto[]> {
  const rows = await prisma.childConsentGrant.findMany({ where: { childId } });
  const byCategory = new Map(rows.map((row) => [row.category, row]));
  return CONSENT_MATRIX_CATEGORIES.map((category) => {
    const row = byCategory.get(category);
    return row ? ConsentMatrixEntryDto.from(row) : ConsentMatrixEntryDto.none(category);
  });
}
