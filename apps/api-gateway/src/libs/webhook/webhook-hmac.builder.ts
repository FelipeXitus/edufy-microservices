import { Inject, Injectable } from '@nestjs/common';
import { createHmac } from 'node:crypto';
import webhookConfig, {
  type WebhookConfig,
} from '../configuration/webhook.config';

@Injectable()
export class WebhookHMACBuilder {
  constructor(
    @Inject(webhookConfig.KEY)
    private readonly webhookConfig: WebhookConfig,
  ) {}

  buildForPayload(payload: Record<string, unknown> | Buffer | undefined): string {
    const payloadString = this.serialize(payload ?? '');
    return createHmac('sha256', this.webhookConfig.secret)
      .update(payloadString)
      .digest('hex');
  }

  private serialize(payload: Record<string, unknown> | Buffer | string): string {
    if (typeof payload === 'string') {
      return payload;
    }
    if (Buffer.isBuffer(payload)) {
      return payload.toString('utf-8');
    }
    return JSON.stringify(payload);
  }
}
