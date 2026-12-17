import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

export class AssignTeacherDto {
  @ApiProperty({ description: 'User id of an existing TEACHER_TA at the same school as the child.' })
  @IsUUID()
  teacherId!: string;
}
