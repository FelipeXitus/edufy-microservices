import { Controller, Logger, UseFilters } from '@nestjs/common';
import {
  Ctx,
  EventPattern,
  MessagePattern,
  Payload,
  RmqContext,
} from '@nestjs/microservices';
import {
  SupportService,
  type TicketResolvedEventPayload,
} from 'app/support/application/support.service';
import { ExceptionFilter } from 'libs/filters/rpc-exception.filter';
import { handleRmqFailure } from 'libs/rabbitmq/rmq-retry.util';
import { CreateTicketDto } from '../dtos/create-ticket.dto';
import { ReplyTicketDto } from '../dtos/reply-ticket.dto';
import { ResolveTicketDto } from '../dtos/resolve-ticket.dto';
import {
  TicketMessageResponseDto,
  TicketResponseDto,
} from '../dtos/ticket-response.dto';

@UseFilters(new ExceptionFilter())
@Controller()
export class SupportController {
  private readonly logger = new Logger(SupportController.name);

  constructor(private readonly supportService: SupportService) {}

  @MessagePattern('create_ticket')
  async createTicket(@Payload() data: CreateTicketDto) {
    const ticket = await this.supportService.createTicket(data);
    return TicketResponseDto.fromEntity(ticket);
  }

  @MessagePattern('list_my_tickets')
  async listMyTickets(@Payload() creatorSubId: string) {
    const tickets = await this.supportService.listMyTickets(creatorSubId);
    return tickets.map((ticket) => TicketResponseDto.fromEntity(ticket));
  }

  @MessagePattern('reply_ticket')
  async replyTicket(
    @Payload() data: { ticketId: string; dto: ReplyTicketDto },
  ) {
    const message = await this.supportService.replyTicket(
      data.ticketId,
      data.dto,
    );
    return TicketMessageResponseDto.fromEntity(message);
  }

  @MessagePattern('resolve_ticket')
  async resolveTicket(
    @Payload() data: { ticketId: string; dto: ResolveTicketDto },
  ) {
    await this.supportService.resolveTicket(data.ticketId, data.dto.resolvedBy);
    const ticket = await this.supportService.getTicketById(data.ticketId);
    return TicketResponseDto.fromEntity(ticket);
  }

  @MessagePattern('get_ticket_by_id')
  async getTicketById(@Payload() id: string) {
    const ticket = await this.supportService.getTicketById(id);
    return TicketResponseDto.fromEntity(ticket);
  }

  @MessagePattern('count_resolved_tickets_by_agent')
  async countResolvedByAgent(@Payload() agentSubId: string) {
    return this.supportService.countResolvedByAgent(agentSubId);
  }

  @EventPattern('user_updated')
  async userUpdated(
    @Payload() data: { user_sub_id: string; name: string; email: string },
    @Ctx() context: RmqContext,
  ) {
    const channel = context.getChannelRef();
    const originalMsg = context.getMessage();
    try {
      await this.supportService.updateTicketCreatorDetails(
        data.user_sub_id,
        data.name,
        data.email,
      );
      channel.ack(originalMsg);
    } catch (error) {
      handleRmqFailure(context, {
        retryExchange: 'support_retry_exchange',
        retryRoutingKey: 'support_retry',
        eventName: 'user_updated',
        error,
        logger: this.logger,
      });
    }
  }

  @EventPattern('ticket_resolved')
  async handleTicketResolved(
    @Payload() payload: TicketResolvedEventPayload,
    @Ctx() context: RmqContext,
  ) {
    const channel = context.getChannelRef();
    const originalMsg = context.getMessage();
    try {
      await this.supportService.sendTicketResolvedEmail(payload);
      channel.ack(originalMsg);
    } catch (error) {
      handleRmqFailure(context, {
        retryExchange: 'support_retry_exchange',
        retryRoutingKey: 'support_retry',
        eventName: 'ticket_resolved',
        error,
        logger: this.logger,
      });
    }
  }
}
