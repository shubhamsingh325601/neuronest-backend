import { Injectable, NotFoundException } from '@nestjs/common';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { PrismaService } from '@common/prisma/prisma.service';
import { AdhdFeedbackEntryDto } from '@modules/adhd-feedback/shared/adhd-feedback.dto';
import { CreateAdhdFeedbackDto } from '@modules/adhd-feedback/shared/dto/create-adhd-feedback.dto';

/** `adhd-feedback:write:own` — PARENT, their own child (no `childId` in the path). */
@Injectable()
export class CreateAdhdFeedbackOwnService {
  constructor(private readonly prisma: PrismaService) {}

  async create(caller: AuthenticatedUser, dto: CreateAdhdFeedbackDto): Promise<AdhdFeedbackEntryDto> {
    const child = await this.prisma.child.findUnique({
      where: { parentId: caller.id },
      select: { id: true },
    });
    if (!child) {
      throw new NotFoundException({
        code: 'CHILD_NOT_FOUND',
        message: 'Create your child profile before adding titration feedback.',
      });
    }

    const row = await this.prisma.adhdFeedbackEntry.create({
      data: {
        childId: child.id,
        recordedById: caller.id,
        doseDescription: dto.doseDescription.trim(),
        response: dto.response,
        notes: dto.notes?.trim() || null,
      },
    });
    return AdhdFeedbackEntryDto.from(row);
  }
}
