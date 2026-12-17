import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Auth } from '@common/authz/auth.decorator';
import { CurrentUser } from '@common/authz/current-user.decorator';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { AdhdFeedbackEntryDto } from '@modules/adhd-feedback/shared/adhd-feedback.dto';
import { ListAdhdFeedbackOwnService } from './list-adhd-feedback-own.service';

@ApiTags('adhd-feedback')
@Controller({ path: 'adhd-feedback', version: '1' })
export class ListAdhdFeedbackOwnController {
  constructor(private readonly listAdhdFeedbackOwnService: ListAdhdFeedbackOwnService) {}

  @Get()
  @Auth('adhd-feedback:write:own')
  @ApiOkResponse({ type: AdhdFeedbackEntryDto, isArray: true })
  @ApiOperation({
    operationId: 'adhdFeedbackListOwn',
    summary: "Parent: their own child's ADHD titration diary, newest first.",
  })
  list(@CurrentUser() caller: AuthenticatedUser): Promise<AdhdFeedbackEntryDto[]> {
    return this.listAdhdFeedbackOwnService.list(caller);
  }
}
