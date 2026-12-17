import { Module } from '@nestjs/common';
import { ListStrategiesController } from './features/list-strategies/list-strategies.controller';
import { ListStrategiesService } from './features/list-strategies/list-strategies.service';

/** Help Now strategy library — seeded for this milestone (NeuroNestle M2.1 — NEURONESTLE_PLAN.md §6/§7 note 5). */
@Module({
  controllers: [ListStrategiesController],
  providers: [ListStrategiesService],
})
export class StrategiesModule {}
