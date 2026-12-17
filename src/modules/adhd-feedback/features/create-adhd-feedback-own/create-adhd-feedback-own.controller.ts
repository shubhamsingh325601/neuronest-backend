import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Auth } from '@common/authz/auth.decorator';
import { CurrentUser } from '@common/authz/current-user.decorator';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { AdhdFeedbackEntryDto } from '@modules/adhd-feedback/shared/adhd-feedback.dto';
import { CreateAdhdFeedbackDto } from '@modules/adhd-feedback/shared/dto/create-adhd-feedback.dto';
import { CreateAdhdFeedbackOwnService } from './create-adhd-feedback-own.service';

@ApiTags('adhd-feedback')
@Controller({ path: 'adhd-feedback', version: '1' })
export class CreateAdhdFeedbackOwnController {
  constructor(private readonly createAdhdFeedbackOwnService: CreateAdhdFeedbackOwnService) {}

  @Post()
  @Auth('adhd-feedback:write:own')
  @ApiCreatedResponse({ type: AdhdFeedbackEntryDto })
  @ApiOperation({
    operationId: 'adhdFeedbackCreateOwn',
    summary: 'Parent: record an ADHD titration diary entry for their own child.',
  })
  create(
    @CurrentUser() caller: AuthenticatedUser,
    @Body() dto: CreateAdhdFeedbackDto,
  ): Promise<AdhdFeedbackEntryDto> {
    return this.createAdhdFeedbackOwnService.create(caller, dto);
  }
}
