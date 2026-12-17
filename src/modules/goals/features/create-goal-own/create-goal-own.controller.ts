import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Auth } from '@common/authz/auth.decorator';
import { CurrentUser } from '@common/authz/current-user.decorator';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { GoalDto } from '@modules/goals/shared/goal.dto';
import { CreateGoalDto } from '@modules/goals/shared/dto/create-goal.dto';
import { CreateGoalOwnService } from './create-goal-own.service';

@ApiTags('goals')
@Controller({ path: 'goals', version: '1' })
export class CreateGoalOwnController {
  constructor(private readonly createGoalOwnService: CreateGoalOwnService) {}

  @Post()
  @Auth('goal:write:own')
  @ApiCreatedResponse({ type: GoalDto })
  @ApiOperation({
    operationId: 'goalCreateOwn',
    summary: 'Parent: create a Pattern-to-Plan goal for their own child.',
  })
  create(
    @CurrentUser() caller: AuthenticatedUser,
    @Body() dto: CreateGoalDto,
  ): Promise<GoalDto> {
    return this.createGoalOwnService.create(caller, dto);
  }
}
