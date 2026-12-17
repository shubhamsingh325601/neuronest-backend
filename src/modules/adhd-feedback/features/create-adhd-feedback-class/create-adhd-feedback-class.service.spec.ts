import { ForbiddenException } from '@nestjs/common';
import { Role } from '@prisma/client';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { CreateAdhdFeedbackClassService } from './create-adhd-feedback-class.service';

describe('CreateAdhdFeedbackClassService', () => {
  const teacherCaller: AuthenticatedUser = { id: 'teacher-1', role: Role.TEACHER_TA } as AuthenticatedUser;

  it('creates an entry when the teacher is assigned to the child', async () => {
    const prisma = {
      child: { findUnique: jest.fn().mockResolvedValue({ id: 'child-1', schoolId: 'school-1' }) },
      teacherChildAssignment: { findUnique: jest.fn().mockResolvedValue({ id: 'assignment-1' }) },
      adhdFeedbackEntry: {
        create: jest.fn().mockResolvedValue({
          id: 'entry-1',
          childId: 'child-1',
          recordedById: 'teacher-1',
          doseDescription: '10mg morning',
          response: 'NO_CHANGE',
          notes: null,
          recordedAt: new Date(),
          createdAt: new Date(),
          updatedAt: new Date(),
        }),
      },
    };
    const service = new CreateAdhdFeedbackClassService(prisma as any);

    const result = await service.create('child-1', teacherCaller, { doseDescription: '10mg morning', response: 'NO_CHANGE' as any });

    expect(result.id).toBe('entry-1');
  });

  it('refuses a teacher with no assignment to the child', async () => {
    const prisma = {
      child: { findUnique: jest.fn().mockResolvedValue({ id: 'child-1', schoolId: 'school-1' }) },
      teacherChildAssignment: { findUnique: jest.fn().mockResolvedValue(null) },
      adhdFeedbackEntry: { create: jest.fn() },
    };
    const service = new CreateAdhdFeedbackClassService(prisma as any);

    await expect(
      service.create('child-1', teacherCaller, { doseDescription: 'x', response: 'NO_CHANGE' as any }),
    ).rejects.toThrow(ForbiddenException);
    expect(prisma.adhdFeedbackEntry.create).not.toHaveBeenCalled();
  });
});
