import { jest } from '@jest/globals';
import { BadRequestException } from '@nestjs/common';
import { EMPTY } from 'rxjs';
import { PaymentWebhook } from './payment.webhook';

describe('PaymentWebhook', () => {
  let webhook: PaymentWebhook;
  let enrollmentsRmqClient: { emit: jest.Mock };

  beforeEach(() => {
    enrollmentsRmqClient = { emit: jest.fn().mockReturnValue(EMPTY) };
    webhook = new PaymentWebhook(enrollmentsRmqClient as never);
  });

  it('enqueues purchase_confirmed event on RabbitMQ', async () => {
    await webhook.handlePaymentWebhook({
      type: 'purchase.confirmed',
      data: { id: 'purchase-123' },
      timestamp: '2027-01-01T12:00:00.000Z',
    });

    expect(enrollmentsRmqClient.emit).toHaveBeenCalledWith(
      'purchase_confirmed',
      {
        purchaseId: 'purchase-123',
        confirmedAt: '2027-01-01T12:00:00.000Z',
      },
    );
  });

  it('throws BadRequestException when purchase id is missing', async () => {
    await expect(
      webhook.handlePaymentWebhook({
        type: 'purchase.confirmed',
        data: {},
        timestamp: '2027-01-01T12:00:00.000Z',
      }),
    ).rejects.toThrow(BadRequestException);
    expect(enrollmentsRmqClient.emit).not.toHaveBeenCalled();
  });
});
