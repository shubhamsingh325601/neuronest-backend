import { ApiProperty } from '@nestjs/swagger';
import { Strategy } from '@prisma/client';

/** A Help Now strategy-library entry (NeuroNestle M2.1 — seeded placeholder content). */
export class StrategyDto {
  @ApiProperty()
  id!: string;

  @ApiProperty({ example: 'Offer a 2-minute movement break' })
  title!: string;

  @ApiProperty({ example: 'A short, low-demand activity to reset before returning to task.' })
  summary!: string;

  @ApiProperty()
  body!: string;

  @ApiProperty({ type: String, nullable: true, example: 'transitions' })
  situationTag!: string | null;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt!: Date;

  static from(row: Strategy): StrategyDto {
    return {
      id: row.id,
      title: row.title,
      summary: row.summary,
      body: row.body,
      situationTag: row.situationTag,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }
}
