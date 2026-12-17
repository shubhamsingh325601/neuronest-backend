import { ApiProperty } from '@nestjs/swagger';
import { School } from '@prisma/client';

/** Full representation of a school, as returned to a platform admin. */
export class SchoolDto {
  @ApiProperty()
  id!: string;

  @ApiProperty({ example: 'Riverside Primary School' })
  name!: string;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt!: Date;

  static from(row: School): SchoolDto {
    return {
      id: row.id,
      name: row.name,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }
}
