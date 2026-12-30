import { Module } from '@nestjs/common';
import { WebhookHMACBuilder } from './webhook-hmac.builder';
import { WebHookGuard } from './webhook.guard';

@Module({
  providers: [WebhookHMACBuilder, WebHookGuard],
  exports: [WebhookHMACBuilder, WebHookGuard],
})
export class WebhookModule {}
