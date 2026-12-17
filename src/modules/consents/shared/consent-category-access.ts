import { ConsentCategory } from '@prisma/client';
import type { PrismaService } from '@common/prisma/prisma.service';

/**
 * Whether the child's parent currently shares one consent-matrix category with the school
 * (NEURONESTLE_PLAN.md §M1.3/§6). First real consumer of `ChildConsentGrant` — M2.3's sharing
 * features (Passport, Evidence Pack) gate school-side access on this; a child's own parent (or
 * PLATFORM_ADMIN) is never gated by their own sharing decision.
 */
export async function isCategoryGranted(
  prisma: PrismaService,
  childId: string,
  category: ConsentCategory,
): Promise<boolean> {
  const row = await prisma.childConsentGrant.findUnique({
    where: { childId_category: { childId, category } },
    select: { revokedAt: true },
  });
  return row !== null && row.revokedAt === null;
}
