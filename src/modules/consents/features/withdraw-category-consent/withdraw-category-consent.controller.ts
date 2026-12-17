import { Body, Controller, HttpCode, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Auth } from '@common/authz/auth.decorator';
import { CurrentUser } from '@common/authz/current-user.decorator';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { ConsentMatrixEntryDto } from '@modules/consents/shared/consent-matrix.dto';
import { WithdrawCategoryConsentDto } from './dto/withdraw-category-consent.dto';
import { WithdrawCategoryConsentService } from './withdraw-category-consent.service';

@ApiTags('consents')
@Controller({ path: 'children', version: '1' })
export class WithdrawCategoryConsentController {
  constructor(private readonly withdrawCategoryConsentService: WithdrawCategoryConsentService) {}

  @Post(':childId/consent-matrix/withdraw')
  @HttpCode(200)
  @Auth('consent:manage:self')
  @ApiOkResponse({ type: ConsentMatrixEntryDto, isArray: true })
  @ApiOperation({
    operationId: 'consentMatrixWithdraw',
    summary: 'PARENT (own child): withdraw one sharing category of the consent matrix. Idempotent.',
  })
  withdraw(
    @Param('childId', ParseUUIDPipe) childId: string,
    @Body() dto: WithdrawCategoryConsentDto,
    @CurrentUser() caller: AuthenticatedUser,
  ): Promise<ConsentMatrixEntryDto[]> {
    return this.withdrawCategoryConsentService.withdraw(childId, caller, dto);
  }
}
