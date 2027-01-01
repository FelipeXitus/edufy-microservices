import { jest } from '@jest/globals';
import { RpcException } from '@nestjs/microservices';
import { Test, TestingModule } from '@nestjs/testing';
import { EMPTY, of, throwError } from 'rxjs';
import { AUTH_SERVICE } from '../../auth/auth.constants';
import { USERS_RMQ_SERVICE } from '../users.constants';
import { UsersService } from './users.service';

function createMockJwt(sub: string): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256' })).toString(
    'base64',
  );
  const payload = Buffer.from(JSON.stringify({ sub })).toString('base64');
  return `${header}.${payload}.signature`;
}

describe('UsersService (api-gateway)', () => {
  let service: UsersService;
  let authClientProxy: { send: jest.Mock };
  let usersRmqClient: { emit: jest.Mock };

  beforeEach(async () => {
    authClientProxy = {
      send: jest.fn(),
    };
    usersRmqClient = {
      emit: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: AUTH_SERVICE,
          useValue: authClientProxy,
        },
        {
          provide: USERS_RMQ_SERVICE,
          useValue: usersRmqClient,
        },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  it('creates user, awaits RabbitMQ user_created event and returns created user details with JWT', async () => {
    const sub = '16a02765-2b17-4c29-9cfb-782b8d8e1f37';
    const jwtAccessToken = createMockJwt(sub);
    authClientProxy.send.mockReturnValue(of({ jwtAccessToken }));
    usersRmqClient.emit.mockReturnValue(EMPTY);

    const result = await service.createUser({
      name: 'Alice Silva',
      email: 'alice@edufy.com',
      password: 'password123',
    });

    expect(authClientProxy.send).toHaveBeenCalledWith('createUser', {
      email: 'alice@edufy.com',
      password: 'password123',
    });
    expect(usersRmqClient.emit).toHaveBeenCalledWith('user_created', {
      sub_id: sub,
      email: 'alice@edufy.com',
      firstName: 'Alice',
      lastName: 'Silva',
    });
    expect(result).toEqual({
      id: sub,
      name: 'Alice Silva',
      email: 'alice@edufy.com',
      jwtAccessToken,
    });
  });

  it('throws RpcException when RabbitMQ publish fails during createUser', async () => {
    const sub = '16a02765-2b17-4c29-9cfb-782b8d8e1f37';
    authClientProxy.send.mockReturnValue(
      of({ jwtAccessToken: createMockJwt(sub) }),
    );
    usersRmqClient.emit.mockReturnValue(
      throwError(() => new Error('RabbitMQ connection error')),
    );

    await expect(
      service.createUser({
        name: 'Alice Silva',
        email: 'alice@edufy.com',
        password: 'password123',
      }),
    ).rejects.toBeInstanceOf(RpcException);
  });

  it('forwards selfAssignRole to auth-api and emits user_role_assigned via RabbitMQ', async () => {
    authClientProxy.send.mockReturnValue(
      of({ sub: 'sub-1', role: 'student' }),
    );
    usersRmqClient.emit.mockReturnValue(EMPTY);

    const result = await service.selfAssignRole('sub-1', { role: 'student' });

    expect(authClientProxy.send).toHaveBeenCalledWith('selfAssignRole', {
      sub: 'sub-1',
      role: 'student',
    });
    expect(usersRmqClient.emit).toHaveBeenCalledWith('user_role_assigned', {
      sub_id: 'sub-1',
      role: 'student',
    });
    expect(result).toBeUndefined();
  });

  it('forwards createSupportAgent, emits user_created via RabbitMQ and maps response with name', async () => {
    authClientProxy.send.mockReturnValue(
      of({ sub: 'agent-1', email: 'agent@edufy.com', role: 'support_agent' }),
    );
    usersRmqClient.emit.mockReturnValue(EMPTY);

    const result = await service.createSupportAgent({
      name: 'Agent Smith',
      email: 'agent@edufy.com',
      password: 'password123',
    });

    expect(authClientProxy.send).toHaveBeenCalledWith('createSupportAgent', {
      email: 'agent@edufy.com',
      password: 'password123',
    });
    expect(usersRmqClient.emit).toHaveBeenCalledWith('user_created', {
      sub_id: 'agent-1',
      email: 'agent@edufy.com',
      firstName: 'Agent',
      lastName: 'Smith',
      role: 'support_agent',
    });
    expect(result).toEqual({
      id: 'agent-1',
      email: 'agent@edufy.com',
      name: 'Agent Smith',
    });
  });

  it('wraps upstream errors in RpcException', async () => {
    authClientProxy.send.mockReturnValue(
      throwError(() => ({ message: 'Email already in use', code: 409 })),
    );

    await expect(
      service.createUser({
        name: 'Alice',
        email: 'alice@edufy.com',
        password: 'password123',
      }),
    ).rejects.toBeInstanceOf(RpcException);
  });
});
