import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Auth } from '@common/authz/auth.decorator';
import { CurrentUser } from '@common/authz/current-user.decorator';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { PassportDto } from '@modules/passport/shared/passport.dto';
import { GetChildPassportService } from './get-child-passport.service';

@ApiTags('passport')
@Controller({ path: 'children', version: '1' })
export class GetChildPassportController {
  constructor(private readonly getChildPassportService: GetChildPassportService) {}

  @Get(':childId/passport')
  @Auth('passport:read')
  @ApiOkResponse({ type: PassportDto })
  @ApiOperation({
    operationId: 'childPassportGet',
    summary: "A one-page aggregate of a child's quick logs, goals and reviews, consent-gated for school-side roles.",
  })
  get(
    @Param('childId', ParseUUIDPipe) childId: string,
    @CurrentUser() caller: AuthenticatedUser,
  ): Promise<PassportDto> {
    return this.getChildPassportService.get(childId, caller);
  }
}
