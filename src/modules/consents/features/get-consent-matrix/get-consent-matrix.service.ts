import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Role } from '@prisma/client';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { PrismaService } from '@common/prisma/prisma.service';
import { loadConsentMatrix } from '@modules/consents/shared/consent-matrix-state';
import { ConsentMatrixEntryDto } from '@modules/consents/shared/consent-matrix.dto';

/**
 * Reads the NeuroNestle consent matrix (M1.3) for a child. `consent:read` is held by PARENT
 * and ADMIN only (Phase 12 decision 5, reused unchanged) - ownership is enforced here.
 */
@Injectable()
export class GetConsentMatrixService {
  constructor(private readonly prisma: PrismaService) {}

  async get(childId: string, caller: AuthenticatedUser): Promise<ConsentMatrixEntryDto[]> {
    const child = await this.prisma.child.findUnique({
      where: { id: childId },
      select: { id: true, parentId: true },
    });
    if (!child) {
      throw new NotFoundException({ code: 'CHILD_NOT_FOUND', message: 'No child with that id.' });
    }
    if (caller.role === Role.PARENT && child.parentId !== caller.id) {
      throw new ForbiddenException({
        code: 'FORBIDDEN',
        message: 'You do not have permission to access this resource.',
      });
    }
    // ADMIN/PLATFORM_ADMIN: no check.
    return loadConsentMatrix(this.prisma, childId);
  }
}
