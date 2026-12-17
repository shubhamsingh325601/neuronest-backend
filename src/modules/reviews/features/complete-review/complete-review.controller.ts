import { Body, Controller, HttpCode, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Auth } from '@common/authz/auth.decorator';
import { CurrentUser } from '@common/authz/current-user.decorator';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { ReviewDto } from '@modules/reviews/shared/review.dto';
import { CompleteReviewDto } from './dto/complete-review.dto';
import { CompleteReviewService } from './complete-review.service';

@ApiTags('reviews')
@Controller({ path: 'children', version: '1' })
export class CompleteReviewController {
  constructor(private readonly completeReviewService: CompleteReviewService) {}

  @Post(':childId/reviews/:id/complete')
  @HttpCode(200)
  @Auth('review:write:class')
  @ApiOkResponse({ type: ReviewDto })
  @ApiOperation({
    operationId: 'reviewComplete',
    summary: "Complete a pending 2-week review; CONTINUE/ADJUST schedules the next one, ACHIEVED/DISCONTINUED ends the goal's cycle.",
  })
  complete(
    @Param('childId', ParseUUIDPipe) childId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() caller: AuthenticatedUser,
    @Body() dto: CompleteReviewDto,
  ): Promise<ReviewDto> {
    return this.completeReviewService.complete(childId, id, caller, dto);
  }
}
