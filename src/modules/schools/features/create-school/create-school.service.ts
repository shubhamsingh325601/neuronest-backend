import { Injectable } from '@nestjs/common';
import { PrismaService } from '@common/prisma/prisma.service';
import { SchoolDto } from '@modules/schools/shared/school.dto';
import { CreateSchoolDto } from './dto/create-school.dto';

/** Platform admin onboards a new school (NeuroNestle organization layer). */
@Injectable()
export class CreateSchoolService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateSchoolDto): Promise<SchoolDto> {
    const school = await this.prisma.school.create({
      data: { name: dto.name.trim() },
    });
    return SchoolDto.from(school);
  }
}
