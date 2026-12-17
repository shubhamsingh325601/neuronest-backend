import { Body, Controller, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Auth } from '@common/authz/auth.decorator';
import { CurrentUser } from '@common/authz/current-user.decorator';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { SchoolMemberDto } from '@modules/schools/shared/school-member.dto';
import { InviteSchoolMemberDto } from './dto/invite-school-member.dto';
import { InviteSchoolMemberService } from './invite-school-member.service';

@ApiTags('schools')
@Controller({ path: 'schools', version: '1' })
export class InviteSchoolMemberController {
  constructor(private readonly inviteSchoolMemberService: InviteSchoolMemberService) {}

  @Post(':id/members/invite')
  @Auth('school-member:manage')
  @ApiCreatedResponse({ type: SchoolMemberDto })
  @ApiOperation({
    operationId: 'schoolMemberInvite',
    summary: "Invite a new or existing user to a school's roster by email, with a school-scoped role.",
  })
  invite(
    @Param('id', ParseUUIDPipe) schoolId: string,
    @Body() dto: InviteSchoolMemberDto,
    @CurrentUser() caller: AuthenticatedUser,
  ): Promise<SchoolMemberDto> {
    return this.inviteSchoolMemberService.invite(schoolId, dto, caller);
  }
}
