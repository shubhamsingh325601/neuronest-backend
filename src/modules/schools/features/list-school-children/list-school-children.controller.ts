import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Auth } from '@common/authz/auth.decorator';
import { CurrentUser } from '@common/authz/current-user.decorator';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { ChildDto } from '@modules/children/shared/child.dto';
import { ListSchoolChildrenService } from './list-school-children.service';

@ApiTags('schools')
@Controller({ path: 'schools', version: '1' })
export class ListSchoolChildrenController {
  constructor(private readonly listSchoolChildrenService: ListSchoolChildrenService) {}

  @Get(':id/children')
  @Auth('child:read:school')
  @ApiOkResponse({ type: ChildDto, isArray: true })
  @ApiOperation({
    operationId: 'schoolChildrenList',
    summary: "SENCo/Practice Lead/platform admin: a school's children roster.",
  })
  list(
    @Param('id', ParseUUIDPipe) schoolId: string,
    @CurrentUser() caller: AuthenticatedUser,
  ): Promise<ChildDto[]> {
    return this.listSchoolChildrenService.list(schoolId, caller);
  }
}
