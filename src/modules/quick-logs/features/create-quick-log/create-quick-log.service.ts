import { BadRequestException, Injectable } from '@nestjs/common';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { PrismaService } from '@common/prisma/prisma.service';
import { QuickLogDto } from '@modules/quick-logs/shared/quick-log.dto';
import { assertQuickLogChildAccess } from '@modules/quick-logs/shared/assert-quick-log-child-access';
import { CreateQuickLogDto } from './dto/create-quick-log.dto';

/** `log:write` — see `assertQuickLogChildAccess` for the per-role scoping this enforces. */
@Injectable()
export class CreateQuickLogService {
  constructor(private readonly prisma: PrismaService) {}

  async create(
    childId: string,
    caller: AuthenticatedUser,
    dto: CreateQuickLogDto,
  ): Promise<QuickLogDto> {
    await assertQuickLogChildAccess(this.prisma, childId, caller);

    const occurredAt = dto.occurredAt ? new Date(dto.occurredAt) : new Date();
    if (occurredAt.getTime() > Date.now()) {
      throw new BadRequestException({
        code: 'OCCURRED_AT_IN_FUTURE',
        message: 'occurredAt cannot be in the future.',
      });
    }

    const row = await this.prisma.quickLog.create({
      data: {
        childId,
        authorId: caller.id,
        category: dto.category,
        note: dto.note.trim(),
        occurredAt,
      },
    });
    return QuickLogDto.from(row);
  }
}
