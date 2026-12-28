import {
  CanActivate,
  ExecutionContext,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { type Request } from 'express';
import { IncomingMessage } from 'http';
import { IS_PUBLIC_KEY } from './public.decorator';

export type AuthenticatedRequest = Request &
  IncomingMessage & {
    sub: string;
  };

@Injectable()
export class JwtGuard implements CanActivate {
  private readonly logger: Logger = new Logger(JwtGuard.name);

  constructor(
    private readonly jwtService: JwtService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const request = this.getRequest(context);
    const token = this.getToken(request);

    try {
      const payload = await this.jwtService.verifyAsync<{ sub?: string }>(
        token,
      );
      if (!payload?.sub) {
        throw new UnauthorizedException('Invalid JWT token');
      }
      request.sub = payload.sub;
      return true;
    } catch (e) {
      this.logger.error('JWT validation failed', e);
      throw new UnauthorizedException('Invalid JWT token');
    }
  }

  private getRequest(context: ExecutionContext): AuthenticatedRequest {
    return context.switchToHttp().getRequest<AuthenticatedRequest>();
  }

  private getToken(request: Request): string {
    const authorization = request.headers['authorization'];
    if (!authorization || Array.isArray(authorization)) {
      throw new UnauthorizedException(
        'Authorization header is missing or malformed',
      );
    }

    const [scheme, token] = authorization.split(' ');
    if (scheme !== 'Bearer' || !token) {
      throw new UnauthorizedException(
        'Authorization header is missing or malformed',
      );
    }

    return token;
  }
}
