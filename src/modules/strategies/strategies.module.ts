import { Module } from '@nestjs/common';
import { ListStrategiesController } from './features/list-strategies/list-strategies.controller';
import { ListStrategiesService } from './features/list-strategies/list-strategies.service';
import { ListSituationsController } from './features/list-situations/list-situations.controller';
import { ListSituationsService } from './features/list-situations/list-situations.service';

/**
 * Help Now strategy library — seeded for this milestone (NeuroNestle M2.1/M2.2 —
 * NEURONESTLE_PLAN.md §6/§7 note 5).
 */
@Module({
  controllers: [ListStrategiesController, ListSituationsController],
  providers: [ListStrategiesService, ListSituationsService],
})
export class StrategiesModule {}
