import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Auth } from '@common/authz/auth.decorator';
import { CurrentUser } from '@common/authz/current-user.decorator';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { LoadReportDto } from '@modules/reports/shared/load-report.dto';
import { GetLoadReportSchoolService } from './get-load-report-school.service';

@ApiTags('reports')
@Controller({ path: 'schools', version: '1' })
export class GetLoadReportSchoolController {
  constructor(private readonly getLoadReportSchoolService: GetLoadReportSchoolService) {}

  @Get(':id/reports/load')
  @Auth('report:load:school')
  @ApiOkResponse({ type: LoadReportDto })
  @ApiOperation({
    operationId: 'reportLoadGetSchool',
    summary: "SENCo/Practice Lead: every teacher's current classroom load at a school.",
  })
  get(
    @Param('id', ParseUUIDPipe) schoolId: string,
    @CurrentUser() caller: AuthenticatedUser,
  ): Promise<LoadReportDto> {
    return this.getLoadReportSchoolService.get(schoolId, caller);
  }
}
