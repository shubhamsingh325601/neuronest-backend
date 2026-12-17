import { Module } from '@nestjs/common';
import { CreateGoalOwnController } from './features/create-goal-own/create-goal-own.controller';
import { CreateGoalOwnService } from './features/create-goal-own/create-goal-own.service';
import { ListGoalsOwnController } from './features/list-goals-own/list-goals-own.controller';
import { ListGoalsOwnService } from './features/list-goals-own/list-goals-own.service';
import { UpdateGoalOwnController } from './features/update-goal-own/update-goal-own.controller';
import { UpdateGoalOwnService } from './features/update-goal-own/update-goal-own.service';
import { LinkGoalObservationOwnController } from './features/link-goal-observation-own/link-goal-observation-own.controller';
import { LinkGoalObservationOwnService } from './features/link-goal-observation-own/link-goal-observation-own.service';
import { CreateGoalClassController } from './features/create-goal-class/create-goal-class.controller';
import { CreateGoalClassService } from './features/create-goal-class/create-goal-class.service';
import { ListGoalsClassController } from './features/list-goals-class/list-goals-class.controller';
import { ListGoalsClassService } from './features/list-goals-class/list-goals-class.service';
import { UpdateGoalClassController } from './features/update-goal-class/update-goal-class.controller';
import { UpdateGoalClassService } from './features/update-goal-class/update-goal-class.service';
import { LinkGoalObservationClassController } from './features/link-goal-observation-class/link-goal-observation-class.controller';
import { LinkGoalObservationClassService } from './features/link-goal-observation-class/link-goal-observation-class.service';

/**
 * Pattern-to-Plan goals (NeuroNestle M2.1 — NEURONESTLE_PLAN.md §6). Two route families per
 * the §3 permission split: "own" (`goal:write:own`, PARENT, under `/v1/goals` — no `childId`
 * in the path, resolved from the caller's own child) and "class" (`goal:write:class`,
 * SENCO_ADMIN/PRACTICE_LEAD/TEACHER_TA, under `/v1/children/:childId/goals`).
 */
@Module({
  controllers: [
    CreateGoalOwnController,
    ListGoalsOwnController,
    UpdateGoalOwnController,
    LinkGoalObservationOwnController,
    CreateGoalClassController,
    ListGoalsClassController,
    UpdateGoalClassController,
    LinkGoalObservationClassController,
  ],
  providers: [
    CreateGoalOwnService,
    ListGoalsOwnService,
    UpdateGoalOwnService,
    LinkGoalObservationOwnService,
    CreateGoalClassService,
    ListGoalsClassService,
    UpdateGoalClassService,
    LinkGoalObservationClassService,
  ],
})
export class GoalsModule {}
