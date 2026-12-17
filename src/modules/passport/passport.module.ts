import { Module } from '@nestjs/common';
import { GetChildPassportController } from './features/get-child-passport/get-child-passport.controller';
import { GetChildPassportService } from './features/get-child-passport/get-child-passport.service';

@Module({
  controllers: [GetChildPassportController],
  providers: [GetChildPassportService],
})
export class PassportModule {}
