import { Body, Controller, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Auth } from '@common/authz/auth.decorator';
import { CurrentUser } from '@common/authz/current-user.decorator';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { SchoolMemberDto } from '@modules/schools/shared/school-member.dto';
import { AddSchoolMemberDto } from './dto/add-school-member.dto';
import { AddSchoolMemberService } from './add-school-member.service';

@ApiTags('schools')
@Controller({ path: 'schools', version: '1' })
export class AddSchoolMemberController {
  constructor(private readonly addSchoolMemberService: AddSchoolMemberService) {}

  @Post(':id/members')
  @Auth('school-member:manage')
  @ApiCreatedResponse({ type: SchoolMemberDto })
  @ApiOperation({
    operationId: 'schoolMemberAdd',
    summary: 'Add a user to a school roster with a school-scoped role.',
  })
  add(
    @Param('id', ParseUUIDPipe) schoolId: string,
    @Body() dto: AddSchoolMemberDto,
    @CurrentUser() caller: AuthenticatedUser,
  ): Promise<SchoolMemberDto> {
    return this.addSchoolMemberService.add(schoolId, dto, caller);
  }
}
