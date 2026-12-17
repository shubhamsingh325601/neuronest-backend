import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Auth } from '@common/authz/auth.decorator';
import { CurrentUser } from '@common/authz/current-user.decorator';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { GoalDto } from '@modules/goals/shared/goal.dto';
import { ListGoalsOwnService } from './list-goals-own.service';

@ApiTags('goals')
@Controller({ path: 'goals', version: '1' })
export class ListGoalsOwnController {
  constructor(private readonly listGoalsOwnService: ListGoalsOwnService) {}

  @Get()
  @Auth('goal:write:own')
  @ApiOkResponse({ type: GoalDto, isArray: true })
  @ApiOperation({
    operationId: 'goalListOwn',
    summary: "Parent: their own child's goals, newest first.",
  })
  list(@CurrentUser() caller: AuthenticatedUser): Promise<GoalDto[]> {
    return this.listGoalsOwnService.list(caller);
  }
}
