import { ApiProperty } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { IsEnum, IsUUID } from 'class-validator';
import { SCHOOL_SCOPED_ROLES } from '@modules/schools/shared/school-scoped-roles';

export class AddSchoolMemberDto {
  @ApiProperty()
  @IsUUID()
  userId!: string;

  @ApiProperty({ enum: SCHOOL_SCOPED_ROLES })
  @IsEnum(Role)
  role!: Role;
}
