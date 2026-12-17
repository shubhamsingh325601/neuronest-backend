import { Body, Controller, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Auth } from '@common/authz/auth.decorator';
import { CurrentUser } from '@common/authz/current-user.decorator';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { GoalObservationDto } from '@modules/goals/shared/goal-observation.dto';
import { LinkGoalObservationDto } from '@modules/goals/shared/dto/link-goal-observation.dto';
import { LinkGoalObservationOwnService } from './link-goal-observation-own.service';

@ApiTags('goals')
@Controller({ path: 'goals', version: '1' })
export class LinkGoalObservationOwnController {
  constructor(private readonly linkGoalObservationOwnService: LinkGoalObservationOwnService) {}

  @Post(':id/observations')
  @Auth('goal:write:own')
  @ApiCreatedResponse({ type: GoalObservationDto })
  @ApiOperation({
    operationId: 'goalLinkObservationOwn',
    summary: 'Parent: link a quick-log observation to one of their own goals.',
  })
  link(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() caller: AuthenticatedUser,
    @Body() dto: LinkGoalObservationDto,
  ): Promise<GoalObservationDto> {
    return this.linkGoalObservationOwnService.link(id, caller, dto);
  }
}
