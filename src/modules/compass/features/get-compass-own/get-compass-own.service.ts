import { Injectable, NotFoundException } from '@nestjs/common';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { PrismaService } from '@common/prisma/prisma.service';
import { CompassDto } from '@modules/compass/shared/compass.dto';
import { getCompassForChild } from '@modules/compass/shared/get-compass-for-child';

/** `compass:read:own` — PARENT's own child's Whole-Child Compass. */
@Injectable()
export class GetCompassOwnService {
  constructor(private readonly prisma: PrismaService) {}

  async get(caller: AuthenticatedUser): Promise<CompassDto> {
    const child = await this.prisma.child.findUnique({
      where: { parentId: caller.id },
      select: { id: true },
    });
    if (!child) {
      throw new NotFoundException({
        code: 'CHILD_NOT_FOUND',
        message: 'No child found for this account yet.',
      });
    }
    return getCompassForChild(this.prisma, child.id);
  }
}
