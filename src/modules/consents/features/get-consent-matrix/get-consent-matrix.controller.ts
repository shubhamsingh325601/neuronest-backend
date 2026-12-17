import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Auth } from '@common/authz/auth.decorator';
import { CurrentUser } from '@common/authz/current-user.decorator';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { ConsentMatrixEntryDto } from '@modules/consents/shared/consent-matrix.dto';
import { GetConsentMatrixService } from './get-consent-matrix.service';

@ApiTags('consents')
@Controller({ path: 'children', version: '1' })
export class GetConsentMatrixController {
  constructor(private readonly getConsentMatrixService: GetConsentMatrixService) {}

  @Get(':childId/consent-matrix')
  @Auth('consent:read')
  @ApiOkResponse({ type: ConsentMatrixEntryDto, isArray: true })
  @ApiOperation({
    operationId: 'consentMatrixGet',
    summary: "Read a child's consent matrix - the child's parent or admin.",
  })
  get(
    @Param('childId', ParseUUIDPipe) childId: string,
    @CurrentUser() caller: AuthenticatedUser,
  ): Promise<ConsentMatrixEntryDto[]> {
    return this.getConsentMatrixService.get(childId, caller);
  }
}
