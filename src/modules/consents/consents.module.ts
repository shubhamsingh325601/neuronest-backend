import { Module } from '@nestjs/common';
import { GetConsentController } from './features/get-consent/get-consent.controller';
import { GetConsentService } from './features/get-consent/get-consent.service';
import { GrantConsentController } from './features/grant-consent/grant-consent.controller';
import { GrantConsentService } from './features/grant-consent/grant-consent.service';
import { WithdrawConsentController } from './features/withdraw-consent/withdraw-consent.controller';
import { WithdrawConsentService } from './features/withdraw-consent/withdraw-consent.service';
import { GetConsentMatrixController } from './features/get-consent-matrix/get-consent-matrix.controller';
import { GetConsentMatrixService } from './features/get-consent-matrix/get-consent-matrix.service';
import { GrantCategoryConsentController } from './features/grant-category-consent/grant-category-consent.controller';
import { GrantCategoryConsentService } from './features/grant-category-consent/grant-category-consent.service';
import { WithdrawCategoryConsentController } from './features/withdraw-category-consent/withdraw-category-consent.controller';
import { WithdrawCategoryConsentService } from './features/withdraw-category-consent/withdraw-category-consent.service';

/**
 * Parent media-consent record (Phase 12): foundation only - no gating, retention or wording.
 * NeuroNestle M1.3 adds the generalised multi-category "consent matrix" (`ChildConsentGrant`)
 * alongside it, reusing the same `consent:manage:self` / `consent:read` permissions.
 */
@Module({
  controllers: [
    GetConsentController,
    GrantConsentController,
    WithdrawConsentController,
    GetConsentMatrixController,
    GrantCategoryConsentController,
    WithdrawCategoryConsentController,
  ],
  providers: [
    GetConsentService,
    GrantConsentService,
    WithdrawConsentService,
    GetConsentMatrixService,
    GrantCategoryConsentService,
    WithdrawCategoryConsentService,
  ],
})
export class ConsentsModule {}
