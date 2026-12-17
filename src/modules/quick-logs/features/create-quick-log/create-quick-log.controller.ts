import { Body, Controller, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Auth } from '@common/authz/auth.decorator';
import { CurrentUser } from '@common/authz/current-user.decorator';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { QuickLogDto } from '@modules/quick-logs/shared/quick-log.dto';
import { CreateQuickLogDto } from './dto/create-quick-log.dto';
import { CreateQuickLogService } from './create-quick-log.service';

@ApiTags('quick-logs')
@Controller({ path: 'children', version: '1' })
export class CreateQuickLogController {
  constructor(private readonly createQuickLogService: CreateQuickLogService) {}

  @Post(':childId/quick-logs')
  @Auth('log:write')
  @ApiCreatedResponse({ type: QuickLogDto })
  @ApiOperation({
    operationId: 'quickLogCreate',
    summary: 'Write a <1 minute observation entry for a child.',
  })
  create(
    @Param('childId', ParseUUIDPipe) childId: string,
    @CurrentUser() caller: AuthenticatedUser,
    @Body() dto: CreateQuickLogDto,
  ): Promise<QuickLogDto> {
    return this.createQuickLogService.create(childId, caller, dto);
  }
}
