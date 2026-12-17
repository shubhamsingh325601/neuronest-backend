import { ApiProperty } from '@nestjs/swagger';
import { QuickLog, QuickLogCategory } from '@prisma/client';

/** A single <1-minute observation entry (NeuroNestle M2.1). */
export class QuickLogDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  childId!: string;

  @ApiProperty({ description: 'The user who wrote this entry.' })
  authorId!: string;

  @ApiProperty({ enum: QuickLogCategory })
  category!: QuickLogCategory;

  @ApiProperty({ example: 'Covered ears and left the room when the fire alarm tested.' })
  note!: string;

  @ApiProperty({ type: String, format: 'date-time' })
  occurredAt!: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt!: Date;

  static from(row: QuickLog): QuickLogDto {
    return {
      id: row.id,
      childId: row.childId,
      authorId: row.authorId,
      category: row.category,
      note: row.note,
      occurredAt: row.occurredAt,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }
}
