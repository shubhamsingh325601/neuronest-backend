import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Auth } from '@common/authz/auth.decorator';
import { CurrentUser } from '@common/authz/current-user.decorator';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { TtsReportDto } from '@modules/reports/shared/tts-report.dto';
import { GetTtsReportService } from './get-tts-report.service';

@ApiTags('reports')
@Controller({ path: 'schools', version: '1' })
export class GetTtsReportController {
  constructor(private readonly getTtsReportService: GetTtsReportService) {}

  @Get(':id/reports/time-to-support')
  @Auth('report:tts')
  @ApiOkResponse({ type: TtsReportDto })
  @ApiOperation({
    operationId: 'reportTtsGet',
    summary: "SENCo/Practice Lead: a school's time-to-support (observation to goal) report.",
  })
  get(
    @Param('id', ParseUUIDPipe) schoolId: string,
    @CurrentUser() caller: AuthenticatedUser,
  ): Promise<TtsReportDto> {
    return this.getTtsReportService.get(schoolId, caller);
  }
}
