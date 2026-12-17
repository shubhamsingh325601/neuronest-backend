import { ApiProperty } from '@nestjs/swagger';
import { Role, SchoolUser, School } from '@prisma/client';

/** One of the caller's own school memberships — the primitive the mobile RoleGate reads. */
export class MySchoolDto {
  @ApiProperty()
  schoolId!: string;

  @ApiProperty({ example: 'Riverside Primary School' })
  schoolName!: string;

  @ApiProperty({ enum: Role })
  role!: Role;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: Date;

  static from(row: SchoolUser & { school: Pick<School, 'name'> }): MySchoolDto {
    return {
      schoolId: row.schoolId,
      schoolName: row.school.name,
      role: row.role,
      createdAt: row.createdAt,
    };
  }
}
