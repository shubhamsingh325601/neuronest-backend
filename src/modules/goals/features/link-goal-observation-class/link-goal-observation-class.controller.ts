import { Body, Controller, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Auth } from '@common/authz/auth.decorator';
import { CurrentUser } from '@common/authz/current-user.decorator';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { GoalObservationDto } from '@modules/goals/shared/goal-observation.dto';
import { LinkGoalObservationDto } from '@modules/goals/shared/dto/link-goal-observation.dto';
import { LinkGoalObservationClassService } from './link-goal-observation-class.service';

@ApiTags('goals')
@Controller({ path: 'children', version: '1' })
export class LinkGoalObservationClassController {
  constructor(private readonly linkGoalObservationClassService: LinkGoalObservationClassService) {}

  @Post(':childId/goals/:id/observations')
  @Auth('goal:write:class')
  @ApiCreatedResponse({ type: GoalObservationDto })
  @ApiOperation({
    operationId: 'goalLinkObservationClass',
    summary: 'SENCo/Practice Lead/Teacher-TA: link a quick-log observation to a goal for a child in their care.',
  })
  link(
    @Param('childId', ParseUUIDPipe) childId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() caller: AuthenticatedUser,
    @Body() dto: LinkGoalObservationDto,
  ): Promise<GoalObservationDto> {
    return this.linkGoalObservationClassService.link(childId, id, caller, dto);
  }
}
