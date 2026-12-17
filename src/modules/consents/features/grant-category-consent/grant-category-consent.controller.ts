import { Body, Controller, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Auth } from '@common/authz/auth.decorator';
import { CurrentUser } from '@common/authz/current-user.decorator';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { ConsentMatrixEntryDto } from '@modules/consents/shared/consent-matrix.dto';
import { GrantCategoryConsentDto } from './dto/grant-category-consent.dto';
import { GrantCategoryConsentService } from './grant-category-consent.service';

@ApiTags('consents')
@Controller({ path: 'children', version: '1' })
export class GrantCategoryConsentController {
  constructor(private readonly grantCategoryConsentService: GrantCategoryConsentService) {}

  @Post(':childId/consent-matrix')
  @Auth('consent:manage:self')
  @ApiCreatedResponse({ type: ConsentMatrixEntryDto, isArray: true })
  @ApiOperation({
    operationId: 'consentMatrixGrant',
    summary: 'PARENT (own child): grant one sharing category of the consent matrix.',
  })
  grant(
    @Param('childId', ParseUUIDPipe) childId: string,
    @Body() dto: GrantCategoryConsentDto,
    @CurrentUser() caller: AuthenticatedUser,
  ): Promise<ConsentMatrixEntryDto[]> {
    return this.grantCategoryConsentService.grant(childId, caller, dto);
  }
}
