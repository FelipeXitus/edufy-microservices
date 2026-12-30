import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { type AuthenticatedRequest } from './jwt.guard';

export const CurrentUserSub = createParamDecorator(
  (_data: never, ctx: ExecutionContext): string => {
    const request = ctx.switchToHttp().getRequest<AuthenticatedRequest>();
    return request.sub;
  },
);

export const CurrentUser = CurrentUserSub;
