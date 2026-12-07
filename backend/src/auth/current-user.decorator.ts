import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { RequestWithUser } from './auth.guard.js';
import type { RequestUser } from './auth.types.js';

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): RequestUser => {
    const request = context.switchToHttp().getRequest<RequestWithUser>();
    if (!request.user) {
      throw new Error('CurrentUser used without AuthGuard');
    }
    return request.user;
  },
);
