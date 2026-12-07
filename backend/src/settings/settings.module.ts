import { Module } from '@nestjs/common';
import { AssessmentSettingsService } from './assessment-settings.service.js';

@Module({
  providers: [AssessmentSettingsService],
  exports: [AssessmentSettingsService],
})
export class SettingsModule {}
