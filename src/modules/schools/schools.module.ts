import { Module } from '@nestjs/common';
import { AuthModule } from '@modules/auth/auth.module';
import { AddSchoolMemberController } from './features/add-school-member/add-school-member.controller';
import { AddSchoolMemberService } from './features/add-school-member/add-school-member.service';
import { CreateSchoolController } from './features/create-school/create-school.controller';
import { CreateSchoolService } from './features/create-school/create-school.service';
import { CreateSchoolChildController } from './features/create-school-child/create-school-child.controller';
import { CreateSchoolChildService } from './features/create-school-child/create-school-child.service';
import { InviteSchoolMemberController } from './features/invite-school-member/invite-school-member.controller';
import { InviteSchoolMemberService } from './features/invite-school-member/invite-school-member.service';
import { ListMySchoolsController } from './features/list-my-schools/list-my-schools.controller';
import { ListMySchoolsService } from './features/list-my-schools/list-my-schools.service';
import { ListSchoolChildrenController } from './features/list-school-children/list-school-children.controller';
import { ListSchoolChildrenService } from './features/list-school-children/list-school-children.service';
import { ListSchoolMembersController } from './features/list-school-members/list-school-members.controller';
import { ListSchoolMembersService } from './features/list-school-members/list-school-members.service';
import { ListSchoolsController } from './features/list-schools/list-schools.controller';
import { ListSchoolsService } from './features/list-schools/list-schools.service';

/**
 * NeuroNestle organization layer (M1.2): the `School` entity that SENCo-admins,
 * teachers, cover staff and the Practice Lead operate within. M1.3 adds the
 * school-scoped child roster (create + list) and the by-email invite path.
 */
@Module({
  imports: [AuthModule], // for InvitationService (ACCOUNT_SETUP tokens on invite-school-member)
  controllers: [
    CreateSchoolController,
    ListSchoolsController,
    AddSchoolMemberController,
    InviteSchoolMemberController,
    ListSchoolMembersController,
    ListMySchoolsController,
    CreateSchoolChildController,
    ListSchoolChildrenController,
  ],
  providers: [
    CreateSchoolService,
    ListSchoolsService,
    AddSchoolMemberService,
    InviteSchoolMemberService,
    ListSchoolMembersService,
    ListMySchoolsService,
    CreateSchoolChildService,
    ListSchoolChildrenService,
  ],
})
export class SchoolsModule {}
