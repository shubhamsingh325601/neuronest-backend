import { Module } from '@nestjs/common';
import { GetBiasReportController } from './features/get-bias-report/get-bias-report.controller';
import { GetBiasReportService } from './features/get-bias-report/get-bias-report.service';
import { GetLoadReportOwnController } from './features/get-load-report-own/get-load-report-own.controller';
import { GetLoadReportOwnService } from './features/get-load-report-own/get-load-report-own.service';
import { GetLoadReportSchoolController } from './features/get-load-report-school/get-load-report-school.controller';
import { GetLoadReportSchoolService } from './features/get-load-report-school/get-load-report-school.service';
import { GetTtsReportController } from './features/get-tts-report/get-tts-report.controller';
import { GetTtsReportService } from './features/get-tts-report/get-tts-report.service';
import { GetFourCircleReportOwnController } from './features/get-fourcircle-report-own/get-fourcircle-report-own.controller';
import { GetFourCircleReportOwnService } from './features/get-fourcircle-report-own/get-fourcircle-report-own.service';
import { GetFourCircleReportClassController } from './features/get-fourcircle-report-class/get-fourcircle-report-class.controller';
import { GetFourCircleReportClassService } from './features/get-fourcircle-report-class/get-fourcircle-report-class.service';

/**
 * Revised reporting (NeuroNestle M3.2 — NEURONESTLE_PLAN.md §6): 4 role-scoped reports over
 * data the rest of M2/M3 already collects — bias audit and Time-to-Support are school-wide
 * only (SENCO_ADMIN/PRACTICE_LEAD); classroom load and the Four-Circle Impact Report split
 * own/class the same way goals/compass do. No new tables, no persisted artifact — every
 * report is computed fresh per request.
 */
@Module({
  controllers: [
    GetBiasReportController,
    GetLoadReportOwnController,
    GetLoadReportSchoolController,
    GetTtsReportController,
    GetFourCircleReportOwnController,
    GetFourCircleReportClassController,
  ],
  providers: [
    GetBiasReportService,
    GetLoadReportOwnService,
    GetLoadReportSchoolService,
    GetTtsReportService,
    GetFourCircleReportOwnService,
    GetFourCircleReportClassService,
  ],
})
export class ReportsModule {}
