import { Injectable } from '@nestjs/common';
import { decodeCursor, toCursorPage } from '@common/pagination/cursor.util';
import { DEFAULT_PAGE_LIMIT } from '@common/pagination/cursor-pagination.query.dto';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { PrismaService } from '@common/prisma/prisma.service';
import { QuickLogDto } from '@modules/quick-logs/shared/quick-log.dto';
import { assertQuickLogChildAccess } from '@modules/quick-logs/shared/assert-quick-log-child-access';
import { ListQuickLogsQueryDto } from './dto/list-quick-logs.query.dto';
import { ListQuickLogsResponseDto } from './dto/list-quick-logs.response.dto';

/** `log:write` also gates reading a child's quick logs back — see `assertQuickLogChildAccess`. */
@Injectable()
export class ListQuickLogsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(
    childId: string,
    caller: AuthenticatedUser,
    query: ListQuickLogsQueryDto,
  ): Promise<ListQuickLogsResponseDto> {
    await assertQuickLogChildAccess(this.prisma, childId, caller);

    const limit = query.limit ?? DEFAULT_PAGE_LIMIT;
    const rows = await this.prisma.quickLog.findMany({
      where: { childId },
      orderBy: [{ occurredAt: 'desc' }, { id: 'desc' }],
      take: limit + 1,
      ...(query.cursor ? { cursor: { id: decodeCursor(query.cursor) }, skip: 1 } : {}),
    });

    const page = toCursorPage(rows, limit, (row) => row.id);
    return { data: page.data.map(QuickLogDto.from), nextCursor: page.nextCursor };
  }
}
