import { Module } from '@nestjs/common';
import { GetCompassOwnController } from './features/get-compass-own/get-compass-own.controller';
import { GetCompassOwnService } from './features/get-compass-own/get-compass-own.service';
import { GetCompassClassController } from './features/get-compass-class/get-compass-class.controller';
import { GetCompassClassService } from './features/get-compass-class/get-compass-class.service';

/**
 * Whole-Child Compass (NeuroNestle M3.1 — NEURONESTLE_PLAN.md §6). Two route families per
 * the §3 permission split: "own" (`compass:read:own`, PARENT, under `/v1/compass` — no
 * `childId` in the path, resolved from the caller's own child) and "class"
 * (`compass:read:class`, SENCO_ADMIN/PRACTICE_LEAD/TEACHER_TA, under
 * `/v1/children/:childId/compass`). No persisted artifact — computed fresh every request,
 * same as the Evidence Pack.
 */
@Module({
  controllers: [GetCompassOwnController, GetCompassClassController],
  providers: [GetCompassOwnService, GetCompassClassService],
})
export class CompassModule {}
