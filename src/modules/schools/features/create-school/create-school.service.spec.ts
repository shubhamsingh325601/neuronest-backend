import { Test } from '@nestjs/testing';
import { PrismaService } from '@common/prisma/prisma.service';
import { CreateSchoolService } from './create-school.service';

describe('CreateSchoolService', () => {
  const prisma = { school: { create: jest.fn() } };
  let service: CreateSchoolService;

  beforeEach(async () => {
    jest.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [CreateSchoolService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get(CreateSchoolService);
  });

  it('creates a trimmed school', async () => {
    prisma.school.create.mockResolvedValue({
      id: 'school-1',
      name: 'Riverside Primary School',
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const result = await service.create({ name: '  Riverside Primary School  ' });

    expect(prisma.school.create).toHaveBeenCalledWith({
      data: { name: 'Riverside Primary School' },
    });
    expect(result.id).toBe('school-1');
  });
});
