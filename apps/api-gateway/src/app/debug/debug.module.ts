import { Module } from '@nestjs/common';
import { WebhookModule } from '../../libs/webhook/webhook.module';
import { DebugController } from './debug.controller';

@Module({
  imports: [WebhookModule],
  controllers: [DebugController],
})
export class DebugModule {}
