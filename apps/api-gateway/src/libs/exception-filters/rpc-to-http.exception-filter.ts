import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus,
} from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import { Request, Response } from 'express';

interface RpcErrorPayload {
  message?: string | string[];
  code?: number;
  statusCode?: number;
  status?: number;
  name?: string;
}

@Catch(RpcException)
export class RpcToHttpExceptionFilter implements ExceptionFilter<RpcException> {
  catch(exception: RpcException, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const error = exception.getError();
    const { status, message } = this.extractErrorDetails(error);

    response.status(status).json({
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.url,
      message,
    });
  }

  private extractErrorDetails(error: string | object): {
    status: number;
    message: string | string[];
  } {
    if (typeof error === 'string') {
      return {
        status: HttpStatus.INTERNAL_SERVER_ERROR,
        message: error,
      };
    }

    const payload = error as RpcErrorPayload;

    if (payload.name === 'TimeoutError') {
      return {
        status: HttpStatus.GATEWAY_TIMEOUT,
        message: 'Upstream microservice timed out',
      };
    }

    const rawCode = payload.code ?? payload.statusCode ?? payload.status;
    const status =
      typeof rawCode === 'number' && rawCode >= 100 && rawCode <= 599
        ? rawCode
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const message = payload.message ?? 'Internal Server Error';

    return { status, message };
  }
}
