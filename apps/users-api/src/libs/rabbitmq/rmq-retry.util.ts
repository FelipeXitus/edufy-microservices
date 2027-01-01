import { Logger } from '@nestjs/common';
import { RmqContext } from '@nestjs/microservices';

export interface RmqRetryOptions {
  retryExchange: string;
  retryRoutingKey: string;
  eventName: string;
  error: unknown;
  logger: Logger;
  maxRetries?: number;
}

interface AmqpMessage {
  content: Buffer;
  properties?: {
    headers?: Record<string, unknown>;
    contentType?: string;
    correlationId?: string;
    messageId?: string;
  };
}

interface AmqpChannel {
  ack(message: AmqpMessage): void;
  nack(message: AmqpMessage, allUpTo?: boolean, requeue?: boolean): void;
  publish(
    exchange: string,
    routingKey: string,
    content: Buffer,
    options?: Record<string, unknown>,
  ): boolean;
}

export function handleRmqFailure(
  context: RmqContext,
  options: RmqRetryOptions,
): void {
  const maxRetries = options.maxRetries ?? 3;
  const channel = context.getChannelRef() as AmqpChannel;
  const originalMsg = context.getMessage() as AmqpMessage;
  const headers = originalMsg.properties?.headers ?? {};
  const rawRetryCount = headers['x-retry-count'];
  const retryCount =
    typeof rawRetryCount === 'number'
      ? rawRetryCount
      : Number(rawRetryCount ?? 0) || 0;
  const errorMessage =
    options.error instanceof Error
      ? options.error.message
      : String(options.error);

  if (retryCount < maxRetries) {
    const nextRetry = retryCount + 1;
    channel.publish(
      options.retryExchange,
      options.retryRoutingKey,
      originalMsg.content,
      {
        persistent: true,
        contentType: originalMsg.properties?.contentType,
        correlationId: originalMsg.properties?.correlationId,
        messageId: originalMsg.properties?.messageId,
        headers: {
          ...headers,
          'x-retry-count': nextRetry,
          'x-last-error': errorMessage,
        },
      },
    );
    channel.ack(originalMsg);
    options.logger.warn(
      `[Retry ${nextRetry}/${maxRetries}] Re-enqueued "${options.eventName}" to ${options.retryExchange} (${errorMessage})`,
    );
    return;
  }

  options.logger.error(
    `[DLQ] Max retries (${maxRetries}) reached for "${options.eventName}". Routing to DLQ. Error: ${errorMessage}`,
  );
  channel.nack(originalMsg, false, false);
}
