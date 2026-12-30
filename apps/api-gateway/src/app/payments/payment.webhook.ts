import {
  BadRequestException,
  Body,
  HttpCode,
  HttpStatus,
  Inject,
  Post,
} from '@nestjs/common';
import { ClientProxy, RpcException } from '@nestjs/microservices';
import { ApiHeader, ApiTags } from '@nestjs/swagger';
import { catchError, firstValueFrom, throwError, timeout } from 'rxjs';
import { Webhook } from '../../libs/webhook/webhook.decorator';
import { WebhookEventDto } from '../../libs/webhook/webhook-event';
import { ENROLLMENTS_SERVICE } from '../enrollments/application/enrollments.service';

@ApiTags('payments')
@ApiHeader({
  name: 'x-hmac-signature',
  description: 'HMAC SHA-256 signature of raw request body',
  required: true,
})
@Webhook('payments/webhook')
export class PaymentWebhook {
  constructor(
    @Inject(ENROLLMENTS_SERVICE)
    private readonly enrollmentsClient: ClientProxy,
  ) {}

  @HttpCode(HttpStatus.NO_CONTENT)
  @Post('')
  async handlePaymentWebhook(@Body() event: WebhookEventDto): Promise<void> {
    if (event.type === 'purchase.confirmed') {
      const purchaseId = event.data?.id;
      if (typeof purchaseId !== 'string' || !purchaseId) {
        throw new BadRequestException(
          'Missing purchase id in purchase.confirmed event',
        );
      }

      await firstValueFrom(
        this.enrollmentsClient
          .send('confirm_purchase', { purchaseId })
          .pipe(
            timeout(5000),
            catchError((err: string | object) =>
              throwError(() => new RpcException(err)),
            ),
          ),
      );
    }
  }
}
