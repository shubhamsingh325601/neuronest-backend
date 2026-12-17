import { ApiProperty } from '@nestjs/swagger';
import { Role, SchoolUser, User } from '@prisma/client';

/** One member of a school's roster, as returned to that school's SENCo-admin or a platform admin. */
export class SchoolMemberDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  userId!: string;

  @ApiProperty({ example: 'Priya Sharma' })
  userName!: string;

  @ApiProperty({ example: 'priya.sharma@example.com' })
  userEmail!: string;

  @ApiProperty({ enum: Role })
  role!: Role;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: Date;

  static from(row: SchoolUser & { user: Pick<User, 'name' | 'email'> }): SchoolMemberDto {
    return {
      id: row.id,
      userId: row.userId,
      userName: row.user.name,
      userEmail: row.user.email,
      role: row.role,
      createdAt: row.createdAt,
    };
  }
}
