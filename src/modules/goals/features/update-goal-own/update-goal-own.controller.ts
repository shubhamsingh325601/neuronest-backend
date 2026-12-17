import { Body, Controller, Param, ParseUUIDPipe, Patch } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Auth } from '@common/authz/auth.decorator';
import { CurrentUser } from '@common/authz/current-user.decorator';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { GoalDto } from '@modules/goals/shared/goal.dto';
import { UpdateGoalDto } from '@modules/goals/shared/dto/update-goal.dto';
import { UpdateGoalOwnService } from './update-goal-own.service';

@ApiTags('goals')
@Controller({ path: 'goals', version: '1' })
export class UpdateGoalOwnController {
  constructor(private readonly updateGoalOwnService: UpdateGoalOwnService) {}

  @Patch(':id')
  @Auth('goal:write:own')
  @ApiOkResponse({ type: GoalDto })
  @ApiOperation({
    operationId: 'goalUpdateOwn',
    summary: 'Parent: update a goal belonging to their own child.',
  })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() caller: AuthenticatedUser,
    @Body() dto: UpdateGoalDto,
  ): Promise<GoalDto> {
    return this.updateGoalOwnService.update(id, caller, dto);
  }
}
