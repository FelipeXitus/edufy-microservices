import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from 'src/app/users/presentation/current-user.decorator';
import { SupportService } from '../../support.service';
import { CreateTicketDto } from '../dtos/create-ticket.dto';

@ApiTags('support')
@ApiBearerAuth()
@Controller('support')
export class LegacySupportController {
  constructor(private readonly supportService: SupportService) {}

  @Post('client/tickets')
  createClientTicket(
    @Body() createTicketDto: CreateTicketDto,
    @CurrentUser() userSub: string,
  ) {
    return this.supportService.createTicket(createTicketDto, userSub);
  }

  @Get('client/users/me/tickets')
  getMyClientTickets(@CurrentUser() userSub: string) {
    return this.supportService.listMyTickets(userSub);
  }

  @HttpCode(HttpStatus.OK)
  @Post('agent/tickets/:id/resolve')
  resolveAgentTicket(
    @Param(
      'id',
      new ParseUUIDPipe({
        exceptionFactory: () =>
          new BadRequestException('Invalid ticket ID format'),
      }),
    )
    ticketId: string,
    @CurrentUser() userSub: string,
  ) {
    return this.supportService.resolveTicket(ticketId, userSub);
  }
}
