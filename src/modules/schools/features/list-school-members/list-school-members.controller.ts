import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Auth } from '@common/authz/auth.decorator';
import { CurrentUser } from '@common/authz/current-user.decorator';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { SchoolMemberDto } from '@modules/schools/shared/school-member.dto';
import { ListSchoolMembersService } from './list-school-members.service';

@ApiTags('schools')
@Controller({ path: 'schools', version: '1' })
export class ListSchoolMembersController {
  constructor(private readonly listSchoolMembersService: ListSchoolMembersService) {}

  @Get(':id/members')
  @Auth('school-member:read')
  @ApiOkResponse({ type: [SchoolMemberDto] })
  @ApiOperation({
    operationId: 'schoolMemberList',
    summary: "A school's full staff roster. No pagination.",
  })
  list(
    @Param('id', ParseUUIDPipe) schoolId: string,
    @CurrentUser() caller: AuthenticatedUser,
  ): Promise<SchoolMemberDto[]> {
    return this.listSchoolMembersService.list(schoolId, caller);
  }
}
