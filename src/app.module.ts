import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerModule } from '@nestjs/throttler';
import { SentryModule } from '@sentry/nestjs/setup';
import { configuration, type AppConfig } from '@common/config/configuration';
import { envValidationSchema } from '@common/config/env.validation';
import { AuthzModule } from '@common/authz/authz.module';
import { JwtAuthGuard } from '@common/authz/jwt-auth.guard';
import { PermissionsGuard } from '@common/authz/permissions.guard';
import { CryptoModule } from '@common/crypto/crypto.module';
import { EmailModule } from '@common/email/email.module';
import { JobsModule } from '@common/jobs/jobs.module';
import { LoggingModule } from '@common/logging/logging.module';
import { MediaStorageModule } from '@common/media-storage/media-storage.module';
import { PushModule } from '@common/push/push.module';
import { AppThrottlerGuard } from '@common/throttler/app-throttler.guard';
import { PrismaModule } from '@common/prisma/prisma.module';
import { AdminModule } from '@modules/admin/admin.module';
import { AuthModule } from '@modules/auth/auth.module';
import { ChildrenModule } from '@modules/children/children.module';
import { DevicesModule } from '@modules/devices/devices.module';
import { ConsentsModule } from '@modules/consents/consents.module';
import { JobsHttpModule } from '@modules/jobs/jobs.module';
import { HealthModule } from '@modules/health/health.module';
import { UsersModule } from '@modules/users/users.module';
import { SchoolsModule } from '@modules/schools/schools.module';
import { QuickLogsModule } from '@modules/quick-logs/quick-logs.module';
import { StrategiesModule } from '@modules/strategies/strategies.module';
import { GoalsModule } from '@modules/goals/goals.module';
import { ReviewsModule } from '@modules/reviews/reviews.module';
import { PassportModule } from '@modules/passport/passport.module';
import { EvidencePackModule } from '@modules/evidence-pack/evidence-pack.module';
import { AdhdFeedbackModule } from '@modules/adhd-feedback/adhd-feedback.module';
import { CompassModule } from '@modules/compass/compass.module';
import { ReportsModule } from '@modules/reports/reports.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
      validationSchema: envValidationSchema,
    }),
    SentryModule.forRoot(),
    LoggingModule,
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<AppConfig, true>) => {
        const throttle = config.get('throttle', { infer: true });
        return {
          throttlers: [{ name: 'default', ttl: throttle.ttlSec * 1000, limit: throttle.limit }],
        };
      },
    }),

    PrismaModule,
    CryptoModule,
    EmailModule,
    JobsModule,
    MediaStorageModule,
    PushModule,
    AuthzModule,

    AuthModule,
    UsersModule,
    SchoolsModule,
    DevicesModule,
    ChildrenModule,
    ConsentsModule,
    QuickLogsModule,
    StrategiesModule,
    GoalsModule,
    ReviewsModule,
    PassportModule,
    EvidencePackModule,
    AdhdFeedbackModule,
    CompassModule,
    ReportsModule,
    HealthModule,
    JobsHttpModule,
    AdminModule,
  ],
  providers: [
    // Guard order: authenticate -> rate limit -> authorize. The limiter keys on user id /
    // email / token (never the client IP), so it must run after JwtAuthGuard sets request.user.
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: AppThrottlerGuard },
    { provide: APP_GUARD, useClass: PermissionsGuard },
  ],
})
export class AppModule {}
