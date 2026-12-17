import { Injectable } from '@nestjs/common';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { PrismaService } from '@common/prisma/prisma.service';
import { CompassDto } from '@modules/compass/shared/compass.dto';
import { assertCompassClassChildAccess } from '@modules/compass/shared/assert-compass-class-child-access';
import { getCompassForChild } from '@modules/compass/shared/get-compass-for-child';

/** `compass:read:class` — a SENCo/Practice Lead/Teacher-TA's view of a child's Compass. */
@Injectable()
export class GetCompassClassService {
  constructor(private readonly prisma: PrismaService) {}

  async get(childId: string, caller: AuthenticatedUser): Promise<CompassDto> {
    await assertCompassClassChildAccess(this.prisma, childId, caller);
    return getCompassForChild(this.prisma, childId);
  }
}
