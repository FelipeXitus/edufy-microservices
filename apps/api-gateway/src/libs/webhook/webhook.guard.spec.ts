import { jest } from '@jest/globals';
import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { ModuleRef, Reflector } from '@nestjs/core';
import { WebhookHMACBuilder } from './webhook-hmac.builder';
import { WebHookGuard } from './webhook.guard';

describe('WebHookGuard & WebhookHMACBuilder', () => {
  const secret = 'test-webhook-secret';
  const hmacHeader = 'x-hmac-signature';

  let guard: WebHookGuard;
  let builder: WebhookHMACBuilder;

  const createContext = (
    rawBody: Buffer,
    headers: Record<string, string | undefined> = {},
  ): ExecutionContext =>
    ({
      getHandler: () => ({ name: 'handlePaymentWebhook' }),
      getClass: () => ({ name: 'PaymentWebhook' }),
      switchToHttp: () => ({
        getRequest: () => ({
          rawBody,
          headers,
        }),
      }),
    }) as unknown as ExecutionContext;

  beforeEach(() => {
    builder = new WebhookHMACBuilder({ secret, hmacHeader });
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(undefined),
    } as unknown as Reflector;
    const moduleRef = {
      get: jest.fn().mockReturnValue({ secret, hmacHeader }),
    } as unknown as ModuleRef;
    guard = new WebHookGuard(moduleRef, reflector);
  });

  it('allows request with valid HMAC signature', () => {
    const rawBody = Buffer.from(
      JSON.stringify({
        type: 'purchase.confirmed',
        data: { id: 'purchase-1' },
        timestamp: '2026-12-30T00:00:00.000Z',
      }),
    );
    const signature = builder.buildForPayload(rawBody);
    const context = createContext(rawBody, { [hmacHeader]: signature });

    expect(guard.canActivate(context)).toBe(true);
  });

  it('throws ForbiddenException when HMAC header is missing', () => {
    const rawBody = Buffer.from('{}');
    const context = createContext(rawBody, {});

    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });

  it('throws ForbiddenException when HMAC signature is invalid', () => {
    const rawBody = Buffer.from('{"type":"purchase.confirmed"}');
    const context = createContext(rawBody, { [hmacHeader]: 'invalid-sig' });

    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });
});
