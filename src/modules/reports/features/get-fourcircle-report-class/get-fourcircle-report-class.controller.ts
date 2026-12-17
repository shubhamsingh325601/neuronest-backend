import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Auth } from '@common/authz/auth.decorator';
import { CurrentUser } from '@common/authz/current-user.decorator';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { FourCircleReportDto } from '@modules/reports/shared/fourcircle-report.dto';
import { GetFourCircleReportClassService } from './get-fourcircle-report-class.service';

@ApiTags('reports')
@Controller({ path: 'children', version: '1' })
export class GetFourCircleReportClassController {
  constructor(private readonly getFourCircleReportClassService: GetFourCircleReportClassService) {}

  @Get(':childId/reports/four-circle')
  @Auth('report:fourcircle:class')
  @ApiOkResponse({ type: FourCircleReportDto })
  @ApiOperation({
    operationId: 'reportFourCircleGetClass',
    summary: "SENCo/Practice Lead: a child's Four-Circle Impact Report.",
  })
  get(
    @Param('childId', ParseUUIDPipe) childId: string,
    @CurrentUser() caller: AuthenticatedUser,
  ): Promise<FourCircleReportDto> {
    return this.getFourCircleReportClassService.get(childId, caller);
  }
}
