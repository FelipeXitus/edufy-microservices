import {
  applyDecorators,
  Controller,
  SetMetadata,
  UseGuards,
} from '@nestjs/common';
import { Public } from '../../app/users/presentation/public.decorator';
import { type WebhookConfig } from '../configuration/webhook.config';
import { WebHookGuard } from './webhook.guard';

export const WEBHOOK_CONFIG = Symbol.for('webhook-config');

export function Webhook(path: string, config?: WebhookConfig) {
  return applyDecorators(
    Controller(path ?? ''),
    UseGuards(WebHookGuard),
    Public(),
    SetMetadata(WEBHOOK_CONFIG, config),
  );
}
