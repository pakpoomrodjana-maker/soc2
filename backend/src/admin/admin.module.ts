import { Module } from '@nestjs/common';
import { AssessmentsModule } from '../assessments/assessments.module.js';
import { SettingsModule } from '../settings/settings.module.js';
import { AdminController } from './admin.controller.js';

@Module({
  imports: [AssessmentsModule, SettingsModule],
  controllers: [AdminController],
})
export class AdminModule {}
