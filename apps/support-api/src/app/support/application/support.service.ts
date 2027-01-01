import { Inject, Injectable, Logger, Optional } from '@nestjs/common';
import { ClientProxy, RpcException } from '@nestjs/microservices';
import {
  type ISupportRepository,
  SupportRepository,
} from 'app/support/domain/support.repository';
import { TicketMessageEntity } from 'app/support/domain/ticket-message.entity';
import { TicketEntity, TicketStatus } from 'app/support/domain/ticket.entity';
import { SUPPORT_RMQ_SERVICE } from 'app/support/support.constants';
import { EmailAddress } from 'libs/email/email-address';
import { EmailService } from 'libs/email/email.service';
import { defaultIfEmpty, lastValueFrom, timeout } from 'rxjs';
import { CreateTicketDto } from '../presentation/dtos/create-ticket.dto';
import { ReplyTicketDto } from '../presentation/dtos/reply-ticket.dto';

export interface TicketResolvedEventPayload {
  ticketId: string;
  title: string;
  creatorEmail: string;
  resolvedBy: string;
}

@Injectable()
export class SupportService {
  private readonly logger = new Logger(SupportService.name);

  constructor(
    @Inject(SupportRepository)
    private readonly supportRepository: ISupportRepository,
    @Optional() private readonly emailService?: EmailService,
    @Optional()
    @Inject(SUPPORT_RMQ_SERVICE)
    private readonly supportRmqClient?: ClientProxy,
  ) {}

  async createTicket(dto: CreateTicketDto): Promise<TicketEntity> {
    this.logger.log(`Creating ticket for user ${dto.creatorSubId}`);
    return this.supportRepository.createTicket(dto);
  }

  async listMyTickets(creatorSubId: string): Promise<TicketEntity[]> {
    this.logger.log(`Listing tickets for user ${creatorSubId}`);
    return this.supportRepository.listMyTickets(creatorSubId);
  }

  async getTicketById(id: string): Promise<TicketEntity> {
    this.logger.log(`Fetching ticket with ID ${id}`);
    const ticket = await this.supportRepository.findTicketById(id);
    if (!ticket) {
      throw new RpcException({ message: 'Ticket not found', status: 404 });
    }
    return ticket;
  }

  async replyTicket(
    ticketId: string,
    dto: ReplyTicketDto,
  ): Promise<TicketMessageEntity> {
    this.logger.log(
      `Replying to ticket ${ticketId} by user ${dto.authorSubId}`,
    );
    const ticket = await this.supportRepository.findTicketById(ticketId);
    if (!ticket) {
      throw new RpcException({ message: 'Ticket not found', status: 404 });
    }
    if (
      ticket.status === TicketStatus.RESOLVED ||
      ticket.status === TicketStatus.CLOSED
    ) {
      throw new RpcException({
        message: 'Cannot reply to a resolved or closed ticket',
        status: 400,
      });
    }
    return this.supportRepository.createTicketMessage({ ...dto, ticketId });
  }

  async resolveTicket(id: string, resolvedBy: string): Promise<void> {
    this.logger.log(`Resolving ticket ${id} by ${resolvedBy}`);
    const ticket = await this.supportRepository.findTicketById(id);
    if (!ticket) {
      throw new RpcException({ message: 'Ticket not found', status: 404 });
    }
    if (ticket.status === TicketStatus.RESOLVED) {
      throw new RpcException({
        message: 'Ticket already resolved',
        status: 400,
      });
    }
    await this.supportRepository.updateTicketStatus(
      id,
      TicketStatus.RESOLVED,
      resolvedBy,
    );

    if (ticket.creatorEmail) {
      const eventPayload: TicketResolvedEventPayload = {
        ticketId: ticket.id,
        title: ticket.title,
        creatorEmail: ticket.creatorEmail,
        resolvedBy,
      };

      if (this.supportRmqClient) {
        await lastValueFrom(
          this.supportRmqClient
            .emit('ticket_resolved', eventPayload)
            .pipe(timeout(5000), defaultIfEmpty(undefined)),
        );
      } else {
        await this.sendTicketResolvedEmail(eventPayload);
      }
    }
  }

  async sendTicketResolvedEmail(
    payload: TicketResolvedEventPayload,
  ): Promise<void> {
    if (!this.emailService) {
      return;
    }
    await this.emailService.send({
      to: new EmailAddress(payload.creatorEmail),
      subject: `Ticket Resolvido: ${payload.title}`,
      body: `O ticket "${payload.title}" foi resolvido com sucesso por ${payload.resolvedBy}.`,
    });
  }

  async countResolvedByAgent(agentSubId: string): Promise<number> {
    return this.supportRepository.countResolvedByAgent(agentSubId);
  }

  async updateTicketCreatorDetails(
    creatorSubId: string,
    creatorName: string,
    creatorEmail: string,
  ): Promise<void> {
    this.logger.log(
      `Updating creator details for tickets of user ${creatorSubId}`,
    );
    await this.supportRepository.updateTicketCreatorDetails(
      creatorSubId,
      creatorName,
      creatorEmail,
    );
  }
}
