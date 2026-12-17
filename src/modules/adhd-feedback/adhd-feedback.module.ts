import { Module } from '@nestjs/common';
import { CreateAdhdFeedbackOwnController } from './features/create-adhd-feedback-own/create-adhd-feedback-own.controller';
import { CreateAdhdFeedbackOwnService } from './features/create-adhd-feedback-own/create-adhd-feedback-own.service';
import { ListAdhdFeedbackOwnController } from './features/list-adhd-feedback-own/list-adhd-feedback-own.controller';
import { ListAdhdFeedbackOwnService } from './features/list-adhd-feedback-own/list-adhd-feedback-own.service';
import { CreateAdhdFeedbackClassController } from './features/create-adhd-feedback-class/create-adhd-feedback-class.controller';
import { CreateAdhdFeedbackClassService } from './features/create-adhd-feedback-class/create-adhd-feedback-class.service';
import { ListAdhdFeedbackClassController } from './features/list-adhd-feedback-class/list-adhd-feedback-class.controller';
import { ListAdhdFeedbackClassService } from './features/list-adhd-feedback-class/list-adhd-feedback-class.service';

@Module({
  controllers: [
    CreateAdhdFeedbackOwnController,
    ListAdhdFeedbackOwnController,
    CreateAdhdFeedbackClassController,
    ListAdhdFeedbackClassController,
  ],
  providers: [
    CreateAdhdFeedbackOwnService,
    ListAdhdFeedbackOwnService,
    CreateAdhdFeedbackClassService,
    ListAdhdFeedbackClassService,
  ],
})
export class AdhdFeedbackModule {}
