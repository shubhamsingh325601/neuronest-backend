import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Auth } from '@common/authz/auth.decorator';
import { ListSituationsService } from './list-situations.service';

@ApiTags('strategies')
@Controller({ path: 'strategies', version: '1' })
export class ListSituationsController {
  constructor(private readonly listSituationsService: ListSituationsService) {}

  @Get('situations')
  @Auth('strategy:read')
  @ApiOkResponse({ type: String, isArray: true })
  @ApiOperation({
    operationId: 'strategySituationList',
    summary: 'The distinct situation tags across active strategies, for the Help Now picker.',
  })
  list(): Promise<string[]> {
    return this.listSituationsService.list();
  }
}
