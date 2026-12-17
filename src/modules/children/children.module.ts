import { Module } from '@nestjs/common';
import { CreateChildController } from './features/create-child/create-child.controller';
import { CreateChildService } from './features/create-child/create-child.service';
import { ListMyClassController } from './features/list-my-class/list-my-class.controller';
import { ListMyClassService } from './features/list-my-class/list-my-class.service';
import { GetChildController } from './features/get-child/get-child.controller';
import { GetChildService } from './features/get-child/get-child.service';
import { ListChildrenController } from './features/list-children/list-children.controller';
import { ListChildrenService } from './features/list-children/list-children.service';
import { AssignTeacherController } from './features/assign-teacher/assign-teacher.controller';
import { AssignTeacherService } from './features/assign-teacher/assign-teacher.service';
import { UpdateChildController } from './features/update-child/update-child.controller';
import { UpdateChildService } from './features/update-child/update-child.service';

/**
 * Core Care Domain foundation (Phase 4): the `Child` record. NeuroNestle M1.3 adds
 * teacher↔child assignment and the TEACHER_TA/COVER_STAFF "my class" view.
 *
 * `ListMyClassController` (`GET /v1/children/my-class`) is registered **before**
 * `GetChildController` (`GET /v1/children/:id`) so Nest's router tries the literal
 * "my-class" path first - otherwise `:id` would match it first and fail `ParseUUIDPipe`.
 */
@Module({
  controllers: [
    CreateChildController,
    ListMyClassController,
    GetChildController,
    ListChildrenController,
    AssignTeacherController,
    UpdateChildController,
  ],
  providers: [
    CreateChildService,
    ListMyClassService,
    GetChildService,
    ListChildrenService,
    AssignTeacherService,
    UpdateChildService,
  ],
  exports: [GetChildService],
})
export class ChildrenModule {}
