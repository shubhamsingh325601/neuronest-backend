import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Auth } from '@common/authz/auth.decorator';
import { CurrentUser } from '@common/authz/current-user.decorator';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { AdhdFeedbackEntryDto } from '@modules/adhd-feedback/shared/adhd-feedback.dto';
import { ListAdhdFeedbackClassService } from './list-adhd-feedback-class.service';

@ApiTags('adhd-feedback')
@Controller({ path: 'children', version: '1' })
export class ListAdhdFeedbackClassController {
  constructor(private readonly listAdhdFeedbackClassService: ListAdhdFeedbackClassService) {}

  @Get(':childId/adhd-feedback')
  @Auth('adhd-feedback:write:class')
  @ApiOkResponse({ type: AdhdFeedbackEntryDto, isArray: true })
  @ApiOperation({
    operationId: 'adhdFeedbackListClass',
    summary: "SENCo/Practice Lead/Teacher-TA: a child's ADHD titration diary, newest first.",
  })
  list(
    @Param('childId', ParseUUIDPipe) childId: string,
    @CurrentUser() caller: AuthenticatedUser,
  ): Promise<AdhdFeedbackEntryDto[]> {
    return this.listAdhdFeedbackClassService.list(childId, caller);
  }
}
