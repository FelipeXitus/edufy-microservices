import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  Logger,
  type RawBodyRequest,
} from '@nestjs/common';
import { ModuleRef, Reflector } from '@nestjs/core';
import { type Request } from 'express';
import { createHmac, timingSafeEqual } from 'node:crypto';
import webhookConfig, {
  type WebhookConfig,
} from '../configuration/webhook.config';
import { WEBHOOK_CONFIG } from './webhook.decorator';

@Injectable()
export class WebHookGuard implements CanActivate {
  private readonly logger = new Logger(WebHookGuard.name);

  constructor(
    private readonly moduleRef: ModuleRef,
    private readonly reflector: Reflector,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context
      .switchToHttp()
      .getRequest<RawBodyRequest<Request>>();

    const headerName = this.getWebhookHeaderName(context).toLowerCase();
    const hmacHeader = request.headers[headerName];

    if (!hmacHeader || Array.isArray(hmacHeader)) {
      throw new ForbiddenException('HMAC header is missing');
    }

    const body = request.rawBody
      ? request.rawBody.toString('utf-8')
      : JSON.stringify(request.body ?? {});

    const expectedHmac = createHmac('sha256', this.getWebhookSecret(context))
      .update(body)
      .digest('hex');

    const expectedBuffer = Buffer.from(expectedHmac, 'utf-8');
    const receivedBuffer = Buffer.from(hmacHeader, 'utf-8');

    const isVerified =
      expectedBuffer.length === receivedBuffer.length &&
      timingSafeEqual(expectedBuffer, receivedBuffer);

    if (!isVerified) {
      const classAndMethod =
        context.getClass().name + '.' + context.getHandler().name;
      this.logger.warn(
        `Invalid HMAC signature for webhook ${classAndMethod}`,
      );
      throw new ForbiddenException('Invalid HMAC signature');
    }

    return true;
  }

  private getWebhookSecret(context: ExecutionContext): string {
    return this.getWebhookConfig(context).secret;
  }

  private getWebhookHeaderName(context: ExecutionContext): string {
    return this.getWebhookConfig(context).hmacHeader;
  }

  private getWebhookConfig(context: ExecutionContext): WebhookConfig {
    const configFromMetadata = this.reflector.getAllAndOverride<WebhookConfig>(
      WEBHOOK_CONFIG,
      [context.getHandler(), context.getClass()],
    );
    if (configFromMetadata) {
      return configFromMetadata;
    }
    return this.moduleRef.get<WebhookConfig>(webhookConfig.KEY, {
      strict: false,
    });
  }
}
