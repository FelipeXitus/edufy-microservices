import {
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  type RawBodyRequest,
  Req,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { type Request } from 'express';
import { WebhookHMACBuilder } from '../../libs/webhook/webhook-hmac.builder';
import { Public } from '../users/presentation/public.decorator';

@ApiTags('debug')
@Public()
@Controller('debug')
export class DebugController {
  constructor(private readonly webhookHmacBuilder: WebhookHMACBuilder) {}

  @HttpCode(HttpStatus.OK)
  @Post('hmac')
  createHmacForPayload(@Req() request: RawBodyRequest<Request>) {
    const hmac = this.webhookHmacBuilder.buildForPayload(
      request.rawBody ?? (request.body as Record<string, unknown>),
    );
    return { hmac };
  }
}
