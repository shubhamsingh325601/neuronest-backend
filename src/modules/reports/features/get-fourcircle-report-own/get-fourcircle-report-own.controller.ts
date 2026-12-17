import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Auth } from '@common/authz/auth.decorator';
import { CurrentUser } from '@common/authz/current-user.decorator';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { FourCircleReportDto } from '@modules/reports/shared/fourcircle-report.dto';
import { GetFourCircleReportOwnService } from './get-fourcircle-report-own.service';

@ApiTags('reports')
@Controller({ path: 'reports', version: '1' })
export class GetFourCircleReportOwnController {
  constructor(private readonly getFourCircleReportOwnService: GetFourCircleReportOwnService) {}

  @Get('four-circle')
  @Auth('report:fourcircle:own')
  @ApiOkResponse({ type: FourCircleReportDto })
  @ApiOperation({
    operationId: 'reportFourCircleGetOwn',
    summary: "Parent: their own child's Four-Circle Impact Report.",
  })
  get(@CurrentUser() caller: AuthenticatedUser): Promise<FourCircleReportDto> {
    return this.getFourCircleReportOwnService.get(caller);
  }
}
