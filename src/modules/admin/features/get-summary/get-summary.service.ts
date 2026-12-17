import { Injectable } from '@nestjs/common';
import { JobStatus, Role, UserStatus } from '@prisma/client';
import { PrismaService } from '@common/prisma/prisma.service';
import { AdminSummaryResponseDto } from './dto/admin-summary.response.dto';

/**
 * D1 (plan 0008) — fixed flat shape, independent `COUNT` queries against already-indexed
 * columns. No materialized view, no new index, no generic analytics surface (§3 row 12) —
 * revisit only if a specific query is measured slow at real data volume.
 *
 * Trimmed for NeuroNestle (see NEURONESTLE_PLAN.md §3/§4): clinician invitations, plans and
 * clinician-assignment counts were dropped once the modules backing them were deleted — those
 * counts would otherwise be frozen (no write path left to change them).
 */
@Injectable()
export class GetSummaryService {
  constructor(private readonly prisma: PrismaService) {}

  async get(): Promise<AdminSummaryResponseDto> {
    const [activeParents, deadJobs] = await Promise.all([
      this.prisma.user.count({ where: { role: Role.PARENT, status: UserStatus.ACTIVE } }),
      this.prisma.job.count({ where: { status: JobStatus.DEAD } }),
    ]);

    return { activeParents, deadJobs };
  }
}
