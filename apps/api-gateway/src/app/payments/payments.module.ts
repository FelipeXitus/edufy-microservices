import { Module } from '@nestjs/common';
import { WebhookModule } from '../../libs/webhook/webhook.module';
import { PaymentWebhook } from './payment.webhook';

@Module({
  imports: [WebhookModule],
  controllers: [PaymentWebhook],
})
export class PaymentsModule {}
