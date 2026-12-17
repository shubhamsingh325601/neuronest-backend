import { ApiProperty } from '@nestjs/swagger';
import { QuickLogDto } from '@modules/quick-logs/shared/quick-log.dto';

export class ListQuickLogsResponseDto {
  @ApiProperty({ type: [QuickLogDto] })
  data!: QuickLogDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Pass as `?cursor=` for the next page; null on the last page.',
  })
  nextCursor!: string | null;
}
