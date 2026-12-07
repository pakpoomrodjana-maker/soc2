import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard.js';
import type { RequestUser } from '../auth/auth.types.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { AssessmentsService } from './assessments.service.js';

@Controller('assessments')
@UseGuards(AuthGuard)
export class AssessmentsController {
  constructor(private readonly assessments: AssessmentsService) {}

  @Post()
  create(@Body() body: unknown, @CurrentUser() user: RequestUser) {
    return this.assessments.create(body, user);
  }

  @Get()
  list(@CurrentUser() user: RequestUser) {
    return this.assessments.listOwn(user);
  }

  @Get(':id')
  detail(@Param('id') id: string, @CurrentUser() user: RequestUser) {
    return this.assessments.getDetail(id, user);
  }
}
