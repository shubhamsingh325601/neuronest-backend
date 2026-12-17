import { Injectable } from '@nestjs/common';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { PrismaService } from '@common/prisma/prisma.service';
import { AdhdFeedbackEntryDto } from '@modules/adhd-feedback/shared/adhd-feedback.dto';
import { assertAdhdFeedbackClassChildAccess } from '@modules/adhd-feedback/shared/assert-adhd-feedback-class-child-access';
import { CreateAdhdFeedbackDto } from '@modules/adhd-feedback/shared/dto/create-adhd-feedback.dto';

/** `adhd-feedback:write:class` — SENCO_ADMIN/PRACTICE_LEAD (school) or TEACHER_TA (class assignment). */
@Injectable()
export class CreateAdhdFeedbackClassService {
  constructor(private readonly prisma: PrismaService) {}

  async create(childId: string, caller: AuthenticatedUser, dto: CreateAdhdFeedbackDto): Promise<AdhdFeedbackEntryDto> {
    await assertAdhdFeedbackClassChildAccess(this.prisma, childId, caller);

    const row = await this.prisma.adhdFeedbackEntry.create({
      data: {
        childId,
        recordedById: caller.id,
        doseDescription: dto.doseDescription.trim(),
        response: dto.response,
        notes: dto.notes?.trim() || null,
      },
    });
    return AdhdFeedbackEntryDto.from(row);
  }
}
