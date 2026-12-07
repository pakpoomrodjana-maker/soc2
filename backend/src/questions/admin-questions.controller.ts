import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { AdminGuard } from '../auth/admin.guard.js';
import { AuthGuard } from '../auth/auth.guard.js';
import type { RequestUser } from '../auth/auth.types.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { QuestionsService } from './questions.service.js';

@Controller('admin/questions')
@UseGuards(AuthGuard, AdminGuard)
export class AdminQuestionsController {
  constructor(private readonly questions: QuestionsService) {}

  @Get()
  list() {
    return this.questions.listAll();
  }

  @Post()
  create(@Body() body: unknown, @CurrentUser() user: RequestUser) {
    return this.questions.create(body, user.id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() body: unknown) {
    return this.questions.update(id, body);
  }

  @Delete(':id')
  deactivate(@Param('id') id: string) {
    return this.questions.deactivate(id);
  }
}
