import { Body, Controller, Param, ParseUUIDPipe, Patch } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Auth } from '@common/authz/auth.decorator';
import { CurrentUser } from '@common/authz/current-user.decorator';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { GoalDto } from '@modules/goals/shared/goal.dto';
import { UpdateGoalDto } from '@modules/goals/shared/dto/update-goal.dto';
import { UpdateGoalClassService } from './update-goal-class.service';

@ApiTags('goals')
@Controller({ path: 'children', version: '1' })
export class UpdateGoalClassController {
  constructor(private readonly updateGoalClassService: UpdateGoalClassService) {}

  @Patch(':childId/goals/:id')
  @Auth('goal:write:class')
  @ApiOkResponse({ type: GoalDto })
  @ApiOperation({
    operationId: 'goalUpdateClass',
    summary: 'SENCo/Practice Lead/Teacher-TA: update a goal for a child in their care.',
  })
  update(
    @Param('childId', ParseUUIDPipe) childId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() caller: AuthenticatedUser,
    @Body() dto: UpdateGoalDto,
  ): Promise<GoalDto> {
    return this.updateGoalClassService.update(childId, id, caller, dto);
  }
}
