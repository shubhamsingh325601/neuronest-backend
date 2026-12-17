import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Auth } from '@common/authz/auth.decorator';
import { CurrentUser } from '@common/authz/current-user.decorator';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { GoalDto } from '@modules/goals/shared/goal.dto';
import { ListGoalsClassService } from './list-goals-class.service';

@ApiTags('goals')
@Controller({ path: 'children', version: '1' })
export class ListGoalsClassController {
  constructor(private readonly listGoalsClassService: ListGoalsClassService) {}

  @Get(':childId/goals')
  @Auth('goal:write:class')
  @ApiOkResponse({ type: GoalDto, isArray: true })
  @ApiOperation({
    operationId: 'goalListClass',
    summary: "SENCo/Practice Lead/Teacher-TA: a child's goals, newest first.",
  })
  list(
    @Param('childId', ParseUUIDPipe) childId: string,
    @CurrentUser() caller: AuthenticatedUser,
  ): Promise<GoalDto[]> {
    return this.listGoalsClassService.list(childId, caller);
  }
}
