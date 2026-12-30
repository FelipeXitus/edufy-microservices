import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ClientProxy, RpcException } from '@nestjs/microservices';
import { catchError, firstValueFrom, throwError, timeout } from 'rxjs';
import { ReplyTicketDto } from 'src/app/support/presentation/dtos/reply-ticket.dto';
import { UserEntity } from 'src/app/users/domain/user.entity';
import { USERS_TCP_SERVICE } from 'src/app/users/users.constants';
import { CreateTicketDto } from './presentation/dtos/create-ticket.dto';
import {
  TicketMessageResponseDto,
  TicketResponseDto,
} from './presentation/dtos/ticket-response.dto';

export const SUPPORT_SERVICE = 'SUPPORT_SERVICE';

@Injectable()
export class SupportService {
  constructor(
    @Inject(SUPPORT_SERVICE) private readonly client: ClientProxy,
    @Inject(USERS_TCP_SERVICE) private readonly usersClient: ClientProxy,
  ) {}

  async createTicket(
    createTicketDto: CreateTicketDto,
    creatorSubId: string,
  ): Promise<TicketResponseDto> {
    const user = await this._fetchUserDetails(creatorSubId);
    return firstValueFrom(
      this.send<TicketResponseDto>(this.client, 'create_ticket', {
        ...createTicketDto,
        creatorSubId: user.sub_id,
        creatorName: `${user.firstName} ${user.lastName}`.trim(),
        creatorEmail: user.email,
      }),
    );
  }

  async listMyTickets(userSub: string): Promise<TicketResponseDto[]> {
    return firstValueFrom(
      this.send<TicketResponseDto[]>(this.client, 'list_my_tickets', userSub),
    );
  }

  async replyTicket(
    ticketId: string,
    replyTicketDto: ReplyTicketDto,
    authorSubId: string,
  ): Promise<TicketMessageResponseDto> {
    const user = await this._fetchUserDetails(authorSubId);
    return firstValueFrom(
      this.send<TicketMessageResponseDto>(this.client, 'reply_ticket', {
        ticketId,
        dto: {
          ...replyTicketDto,
          authorSubId: user.sub_id,
          authorName: `${user.firstName} ${user.lastName}`.trim(),
        },
      }),
    );
  }

  async resolveTicket(
    ticketId: string,
    resolvedBy: string,
  ): Promise<TicketResponseDto> {
    const user = await this._fetchUserDetails(resolvedBy);
    if (user.role !== 'support_agent') {
      throw new ForbiddenException(
        'You do not have permission to resolve this ticket',
      );
    }

    return firstValueFrom(
      this.send<TicketResponseDto>(this.client, 'resolve_ticket', {
        ticketId,
        dto: { resolvedBy },
      }),
    );
  }

  getTicketById(ticketId: string): Promise<TicketResponseDto> {
    return firstValueFrom(
      this.send<TicketResponseDto>(this.client, 'get_ticket_by_id', ticketId),
    );
  }

  private async _fetchUserDetails(userSubId: string): Promise<UserEntity> {
    const user = await firstValueFrom(
      this.send<UserEntity | null>(this.usersClient, 'getUserById', userSubId),
    );
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  private send<TResponse>(
    client: ClientProxy,
    pattern: string,
    payload: unknown,
  ) {
    return client.send<TResponse>(pattern, payload).pipe(
      timeout(5000),
      catchError((err: string | object) =>
        throwError(() => new RpcException(err)),
      ),
    );
  }
}
