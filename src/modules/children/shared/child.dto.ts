import { ApiProperty } from '@nestjs/swagger';
import { Child } from '@prisma/client';

/** Full representation of a child, as returned to its parent, SENCo/Practice Lead, or admin. */
export class ChildDto {
  @ApiProperty()
  id!: string;

  @ApiProperty({ type: String, nullable: true, description: 'Null for a school-added child with no linked parent account yet.' })
  parentId!: string | null;

  @ApiProperty({ type: String, nullable: true, description: 'Set when a school (SENCo/Practice Lead/platform admin) added this child.' })
  schoolId!: string | null;

  @ApiProperty({ example: 'Alex' })
  name!: string;

  @ApiProperty({ type: String, format: 'date' })
  dateOfBirth!: Date;

  @ApiProperty({ type: String, nullable: true, description: 'What the family calls the child.' })
  preferredName!: string | null;

  @ApiProperty({ type: String, nullable: true })
  gender!: string | null;

  @ApiProperty({ type: String, nullable: true })
  primaryLanguage!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Parent-written notes on accommodations.',
  })
  accommodations!: string | null;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt!: Date;

  static from(row: Child): ChildDto {
    return {
      id: row.id,
      parentId: row.parentId,
      schoolId: row.schoolId,
      name: row.name,
      dateOfBirth: row.dateOfBirth,
      preferredName: row.preferredName,
      gender: row.gender,
      primaryLanguage: row.primaryLanguage,
      accommodations: row.accommodations,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }
}
