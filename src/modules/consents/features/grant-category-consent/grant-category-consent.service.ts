import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Role } from '@prisma/client';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { PrismaService } from '@common/prisma/prisma.service';
import { loadConsentMatrix } from '@modules/consents/shared/consent-matrix-state';
import { ConsentMatrixEntryDto } from '@modules/consents/shared/consent-matrix.dto';
import { GrantCategoryConsentDto } from './dto/grant-category-consent.dto';

/**
 * Grants (or re-grants) one category of the NeuroNestle consent matrix (M1.3). Only the
 * child's own PARENT may - same role check as `GrantConsentService`. Idempotent in outcome
 * (the category ends up GRANTED either way); upserts the single mutable row for
 * (childId, category) - see `ChildConsentGrant`'s doc comment in schema.prisma for why this
 * is not append-only like `MediaConsent`.
 */
@Injectable()
export class GrantCategoryConsentService {
  constructor(private readonly prisma: PrismaService) {}

  async grant(
    childId: string,
    caller: AuthenticatedUser,
    dto: GrantCategoryConsentDto,
  ): Promise<ConsentMatrixEntryDto[]> {
    const child = await this.prisma.child.findUnique({
      where: { id: childId },
      select: { id: true, parentId: true },
    });
    if (!child) {
      throw new NotFoundException({ code: 'CHILD_NOT_FOUND', message: 'No child with that id.' });
    }
    if (caller.role !== Role.PARENT || child.parentId !== caller.id) {
      throw new ForbiddenException({
        code: 'FORBIDDEN',
        message: "Only the child's parent can manage its consent.",
      });
    }

    await this.prisma.childConsentGrant.upsert({
      where: { childId_category: { childId, category: dto.category } },
      create: { childId, category: dto.category, grantedById: caller.id },
      update: { grantedById: caller.id, grantedAt: new Date(), revokedAt: null },
    });
    return loadConsentMatrix(this.prisma, childId);
  }
}
