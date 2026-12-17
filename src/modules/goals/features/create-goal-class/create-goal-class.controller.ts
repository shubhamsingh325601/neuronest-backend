import { Body, Controller, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Auth } from '@common/authz/auth.decorator';
import { CurrentUser } from '@common/authz/current-user.decorator';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { GoalDto } from '@modules/goals/shared/goal.dto';
import { CreateGoalDto } from '@modules/goals/shared/dto/create-goal.dto';
import { CreateGoalClassService } from './create-goal-class.service';

@ApiTags('goals')
@Controller({ path: 'children', version: '1' })
export class CreateGoalClassController {
  constructor(private readonly createGoalClassService: CreateGoalClassService) {}

  @Post(':childId/goals')
  @Auth('goal:write:class')
  @ApiCreatedResponse({ type: GoalDto })
  @ApiOperation({
    operationId: 'goalCreateClass',
    summary: 'SENCo/Practice Lead/Teacher-TA: create a Pattern-to-Plan goal for a child in their care.',
  })
  create(
    @Param('childId', ParseUUIDPipe) childId: string,
    @CurrentUser() caller: AuthenticatedUser,
    @Body() dto: CreateGoalDto,
  ): Promise<GoalDto> {
    return this.createGoalClassService.create(childId, caller, dto);
  }
}
