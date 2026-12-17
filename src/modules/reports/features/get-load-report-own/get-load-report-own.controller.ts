import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Auth } from '@common/authz/auth.decorator';
import { CurrentUser } from '@common/authz/current-user.decorator';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { LoadReportDto } from '@modules/reports/shared/load-report.dto';
import { GetLoadReportOwnService } from './get-load-report-own.service';

@ApiTags('reports')
@Controller({ path: 'reports', version: '1' })
export class GetLoadReportOwnController {
  constructor(private readonly getLoadReportOwnService: GetLoadReportOwnService) {}

  @Get('load')
  @Auth('report:load:own')
  @ApiOkResponse({ type: LoadReportDto })
  @ApiOperation({
    operationId: 'reportLoadGetOwn',
    summary: "Teacher/TA: their own current classroom load.",
  })
  get(@CurrentUser() caller: AuthenticatedUser): Promise<LoadReportDto> {
    return this.getLoadReportOwnService.get(caller);
  }
}
