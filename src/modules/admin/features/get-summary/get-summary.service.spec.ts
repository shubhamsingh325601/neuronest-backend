import { Test } from '@nestjs/testing';
import { JobStatus, Role, UserStatus } from '@prisma/client';
import { PrismaService } from '@common/prisma/prisma.service';
import { GetSummaryService } from './get-summary.service';

describe('GetSummaryService', () => {
  const prisma = {
    user: { count: jest.fn() },
    job: { count: jest.fn() },
  };
  let service: GetSummaryService;

  beforeEach(async () => {
    jest.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [GetSummaryService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get(GetSummaryService);
  });

  it('runs one independent COUNT per field, with the right filters', async () => {
    prisma.user.count.mockResolvedValueOnce(7);
    prisma.job.count.mockResolvedValue(9);

    const result = await service.get();

    expect(prisma.user.count).toHaveBeenCalledWith({
      where: { role: Role.PARENT, status: UserStatus.ACTIVE },
    });
    expect(prisma.job.count).toHaveBeenCalledWith({ where: { status: JobStatus.DEAD } });

    expect(result).toEqual({ activeParents: 7, deadJobs: 9 });
    expect(result).not.toHaveProperty('activeClinicians');
  });

  it('returns all zeros against an empty database', async () => {
    prisma.user.count.mockResolvedValue(0);
    prisma.job.count.mockResolvedValue(0);

    const result = await service.get();

    expect(result).toEqual({ activeParents: 0, deadJobs: 0 });
  });
});
