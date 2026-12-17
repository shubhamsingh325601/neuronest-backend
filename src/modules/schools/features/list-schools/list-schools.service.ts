import { Injectable } from '@nestjs/common';
import { PrismaService } from '@common/prisma/prisma.service';
import { SchoolDto } from '@modules/schools/shared/school.dto';

/** Platform admin lists every onboarded school. */
@Injectable()
export class ListSchoolsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(): Promise<SchoolDto[]> {
    const schools = await this.prisma.school.findMany({ orderBy: { name: 'asc' } });
    return schools.map(SchoolDto.from);
  }
}
