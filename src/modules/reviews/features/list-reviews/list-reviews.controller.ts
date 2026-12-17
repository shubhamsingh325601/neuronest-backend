import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Auth } from '@common/authz/auth.decorator';
import { CurrentUser } from '@common/authz/current-user.decorator';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { ReviewDto } from '@modules/reviews/shared/review.dto';
import { ListReviewsService } from './list-reviews.service';

@ApiTags('reviews')
@Controller({ path: 'children', version: '1' })
export class ListReviewsController {
  constructor(private readonly listReviewsService: ListReviewsService) {}

  @Get(':childId/reviews')
  @Auth('review:write:class')
  @ApiOkResponse({ type: ReviewDto, isArray: true })
  @ApiOperation({
    operationId: 'reviewList',
    summary: "A child's 2-week reviews, pending and completed.",
  })
  list(
    @Param('childId', ParseUUIDPipe) childId: string,
    @CurrentUser() caller: AuthenticatedUser,
  ): Promise<ReviewDto[]> {
    return this.listReviewsService.list(childId, caller);
  }
}
