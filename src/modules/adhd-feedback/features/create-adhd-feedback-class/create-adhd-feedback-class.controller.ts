import { Body, Controller, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Auth } from '@common/authz/auth.decorator';
import { CurrentUser } from '@common/authz/current-user.decorator';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { AdhdFeedbackEntryDto } from '@modules/adhd-feedback/shared/adhd-feedback.dto';
import { CreateAdhdFeedbackDto } from '@modules/adhd-feedback/shared/dto/create-adhd-feedback.dto';
import { CreateAdhdFeedbackClassService } from './create-adhd-feedback-class.service';

@ApiTags('adhd-feedback')
@Controller({ path: 'children', version: '1' })
export class CreateAdhdFeedbackClassController {
  constructor(private readonly createAdhdFeedbackClassService: CreateAdhdFeedbackClassService) {}

  @Post(':childId/adhd-feedback')
  @Auth('adhd-feedback:write:class')
  @ApiCreatedResponse({ type: AdhdFeedbackEntryDto })
  @ApiOperation({
    operationId: 'adhdFeedbackCreateClass',
    summary: 'SENCo/Practice Lead/Teacher-TA: record an ADHD titration diary entry for a child in their care.',
  })
  create(
    @Param('childId', ParseUUIDPipe) childId: string,
    @CurrentUser() caller: AuthenticatedUser,
    @Body() dto: CreateAdhdFeedbackDto,
  ): Promise<AdhdFeedbackEntryDto> {
    return this.createAdhdFeedbackClassService.create(childId, caller, dto);
  }
}
