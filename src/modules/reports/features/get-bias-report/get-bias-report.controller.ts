import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Auth } from '@common/authz/auth.decorator';
import { CurrentUser } from '@common/authz/current-user.decorator';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { BiasReportDto } from '@modules/reports/shared/bias-report.dto';
import { GetBiasReportService } from './get-bias-report.service';

@ApiTags('reports')
@Controller({ path: 'schools', version: '1' })
export class GetBiasReportController {
  constructor(private readonly getBiasReportService: GetBiasReportService) {}

  @Get(':id/reports/bias')
  @Auth('report:bias')
  @ApiOkResponse({ type: BiasReportDto })
  @ApiOperation({
    operationId: 'reportBiasGet',
    summary: "SENCo/Practice Lead: a school's bias audit, by recorded gender group.",
  })
  get(
    @Param('id', ParseUUIDPipe) schoolId: string,
    @CurrentUser() caller: AuthenticatedUser,
  ): Promise<BiasReportDto> {
    return this.getBiasReportService.get(schoolId, caller);
  }
}
