import { ApiProperty } from '@nestjs/swagger';
import { AdhdFeedbackEntry, AdhdFeedbackResponse } from '@prisma/client';

/** One ADHD medication titration diary entry (NeuroNestle M2.3). */
export class AdhdFeedbackEntryDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  childId!: string;

  @ApiProperty({ description: 'The user who recorded this entry.' })
  recordedById!: string;

  @ApiProperty({ example: '10mg morning dose, increased from 5mg' })
  doseDescription!: string;

  @ApiProperty({ enum: AdhdFeedbackResponse })
  response!: AdhdFeedbackResponse;

  @ApiProperty({ type: String, nullable: true })
  notes!: string | null;

  @ApiProperty({ type: String, format: 'date-time' })
  recordedAt!: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt!: Date;

  static from(row: AdhdFeedbackEntry): AdhdFeedbackEntryDto {
    return {
      id: row.id,
      childId: row.childId,
      recordedById: row.recordedById,
      doseDescription: row.doseDescription,
      response: row.response,
      notes: row.notes,
      recordedAt: row.recordedAt,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }
}
