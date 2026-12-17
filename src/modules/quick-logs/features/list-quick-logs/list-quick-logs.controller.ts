import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Auth } from '@common/authz/auth.decorator';
import { CurrentUser } from '@common/authz/current-user.decorator';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { ListQuickLogsQueryDto } from './dto/list-quick-logs.query.dto';
import { ListQuickLogsResponseDto } from './dto/list-quick-logs.response.dto';
import { ListQuickLogsService } from './list-quick-logs.service';

@ApiTags('quick-logs')
@Controller({ path: 'children', version: '1' })
export class ListQuickLogsController {
  constructor(private readonly listQuickLogsService: ListQuickLogsService) {}

  @Get(':childId/quick-logs')
  @Auth('log:write')
  @ApiOkResponse({ type: ListQuickLogsResponseDto })
  @ApiOperation({
    operationId: 'quickLogList',
    summary: "Cursor-paginated quick logs for a child, newest observation first.",
  })
  list(
    @Param('childId', ParseUUIDPipe) childId: string,
    @CurrentUser() caller: AuthenticatedUser,
    @Query() query: ListQuickLogsQueryDto,
  ): Promise<ListQuickLogsResponseDto> {
    return this.listQuickLogsService.list(childId, caller, query);
  }
}
