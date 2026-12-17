import { Module } from '@nestjs/common';
import { CreateQuickLogController } from './features/create-quick-log/create-quick-log.controller';
import { CreateQuickLogService } from './features/create-quick-log/create-quick-log.service';
import { ListQuickLogsController } from './features/list-quick-logs/list-quick-logs.controller';
import { ListQuickLogsService } from './features/list-quick-logs/list-quick-logs.service';

/** Quick Logs — <1 minute observation entries (NeuroNestle M2.1 — NEURONESTLE_PLAN.md §6). */
@Module({
  controllers: [CreateQuickLogController, ListQuickLogsController],
  providers: [CreateQuickLogService, ListQuickLogsService],
})
export class QuickLogsModule {}
