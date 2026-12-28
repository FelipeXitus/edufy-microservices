import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { type Request } from 'express';
import { Observable } from 'rxjs';
import adminConfig, {
  type AdminConfig,
} from '../../libs/configuration/admin.config';

@Injectable()
export class AdminGuard implements CanActivate {
  constructor(
    @Inject(adminConfig.KEY) private readonly adminConfig: AdminConfig,
  ) {}

  canActivate(
    context: ExecutionContext,
  ): boolean | Promise<boolean> | Observable<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const adminKey = request.headers['x-admin-key'];

    if (!adminKey || Array.isArray(adminKey)) {
      throw new UnauthorizedException('Admin key is missing or malformed');
    }

    if (adminKey !== this.adminConfig.key) {
      throw new UnauthorizedException('Invalid admin key');
    }

    return true;
  }
}
