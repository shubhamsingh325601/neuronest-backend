import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Role } from '@prisma/client';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { PrismaService } from '@common/prisma/prisma.service';
import { loadConsentMatrix } from '@modules/consents/shared/consent-matrix-state';
import { ConsentMatrixEntryDto } from '@modules/consents/shared/consent-matrix.dto';
import { WithdrawCategoryConsentDto } from './dto/withdraw-category-consent.dto';

/**
 * Withdraws one category of the NeuroNestle consent matrix (M1.3), same shape as
 * `WithdrawConsentService`: with no granted row for the category, this is a no-op
 * returning the current (already-NONE) state, not an error.
 */
@Injectable()
export class WithdrawCategoryConsentService {
  constructor(private readonly prisma: PrismaService) {}

  async withdraw(
    childId: string,
    caller: AuthenticatedUser,
    dto: WithdrawCategoryConsentDto,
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

    await this.prisma.childConsentGrant.updateMany({
      where: { childId, category: dto.category, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return loadConsentMatrix(this.prisma, childId);
  }
}
