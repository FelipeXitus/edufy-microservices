import { jest } from '@jest/globals';
import { ForbiddenException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { of } from 'rxjs';
import { UserEntity } from 'src/app/users/domain/user.entity';
import { USERS_TCP_SERVICE } from 'src/app/users/users.constants';
import { SUPPORT_SERVICE, SupportService } from './support.service';

describe('SupportService', () => {
  let service: SupportService;
  let supportClient: { send: jest.Mock };
  let usersClient: { send: jest.Mock };

  beforeEach(async () => {
    supportClient = { send: jest.fn() };
    usersClient = { send: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SupportService,
        {
          provide: SUPPORT_SERVICE,
          useValue: supportClient,
        },
        {
          provide: USERS_TCP_SERVICE,
          useValue: usersClient,
        },
      ],
    }).compile();

    service = module.get<SupportService>(SupportService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('listMyTickets', () => {
    it('should list tickets for the current user', async () => {
      const userSub = 'user-sub-123';
      const tickets = [{ id: '1', title: 'Issue 1' }];

      supportClient.send.mockReturnValue(of(tickets));

      const result = await service.listMyTickets(userSub);

      expect(supportClient.send).toHaveBeenCalledWith(
        'list_my_tickets',
        userSub,
      );
      expect(result).toEqual(tickets);
    });
  });

  describe('resolveTicket', () => {
    it('rejects non-support_agent users with ForbiddenException', async () => {
      const student: UserEntity = {
        sub_id: 'student-1',
        firstName: 'John',
        lastName: 'Doe',
        email: 'john@example.com',
        role: 'student',
      };
      usersClient.send.mockReturnValue(of(student));

      await expect(
        service.resolveTicket('ticket-1', 'student-1'),
      ).rejects.toThrow(ForbiddenException);
      expect(supportClient.send).not.toHaveBeenCalled();
    });

    it('allows support_agent users to resolve tickets', async () => {
      const agent: UserEntity = {
        sub_id: 'agent-1',
        firstName: 'Agent',
        lastName: 'Smith',
        email: 'agent@example.com',
        role: 'support_agent',
      };
      const resolvedTicket = { id: 'ticket-1', status: 'resolved' };

      usersClient.send.mockReturnValue(of(agent));
      supportClient.send.mockReturnValue(of(resolvedTicket));

      const result = await service.resolveTicket('ticket-1', 'agent-1');

      expect(supportClient.send).toHaveBeenCalledWith('resolve_ticket', {
        ticketId: 'ticket-1',
        dto: { resolvedBy: 'agent-1' },
      });
      expect(result).toEqual(resolvedTicket);
    });
  });
});
