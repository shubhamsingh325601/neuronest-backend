import { ApiProperty } from '@nestjs/swagger';
import { TeacherChildAssignment } from '@prisma/client';

/** A teacher/TA ↔ child assignment (NeuroNestle M1.3), as returned to the SENCo/Practice Lead who manages it. */
export class TeacherChildAssignmentDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  teacherId!: string;

  @ApiProperty()
  childId!: string;

  @ApiProperty()
  assignedById!: string;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: Date;

  static from(row: TeacherChildAssignment): TeacherChildAssignmentDto {
    return {
      id: row.id,
      teacherId: row.teacherId,
      childId: row.childId,
      assignedById: row.assignedById,
      createdAt: row.createdAt,
    };
  }
}
