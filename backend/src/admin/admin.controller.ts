import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  UseGuards,
} from '@nestjs/common';
import { AdminGuard } from '../auth/admin.guard.js';
import { AuthGuard } from '../auth/auth.guard.js';
import type { RequestUser } from '../auth/auth.types.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { AssessmentSettingsService } from '../settings/assessment-settings.service.js';
import { AssessmentsService } from '../assessments/assessments.service.js';

@Controller('admin')
@UseGuards(AuthGuard, AdminGuard)
export class AdminController {
  constructor(
    private readonly assessments: AssessmentsService,
    private readonly settings: AssessmentSettingsService,
  ) {}

  @Get('stats')
  stats() {
    return this.assessments.getStats();
  }

  @Get('assessments')
  listAssessments() {
    return this.assessments.listAll();
  }

  @Get('assessments/:id')
  getAssessment(@Param('id') id: string, @CurrentUser() user: RequestUser) {
    return this.assessments.getDetail(id, user);
  }

  @Patch('answers/:id')
  updateAnswer(
    @Param('id') id: string,
    @Body() body: unknown,
    @CurrentUser() user: RequestUser,
  ) {
    return this.assessments.updateComment(id, body, user.id);
  }

  @Get('settings')
  getSettings() {
    return this.settings.get();
  }

  @Patch('settings')
  updateSettings(@Body() body: unknown, @CurrentUser() user: RequestUser) {
    return this.settings.update(body, user.id);
  }
}
