import { jest } from '@jest/globals';
import { RpcException } from '@nestjs/microservices';
import { Test, TestingModule } from '@nestjs/testing';
import { firstValueFrom, of, throwError } from 'rxjs';
import { AUTH_SERVICE } from '../../auth/auth.constants';
import { UsersService } from './users.service';

describe('UsersService (api-gateway)', () => {
  let service: UsersService;
  let authClientProxy: { send: jest.Mock };

  beforeEach(async () => {
    authClientProxy = {
      send: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: AUTH_SERVICE,
          useValue: authClientProxy,
        },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  it('forwards createUser credentials to auth-api', async () => {
    authClientProxy.send.mockReturnValue(of({ jwtAccessToken: 'jwt-1' }));

    const result = await firstValueFrom(
      service.createUser({
        name: 'Alice',
        email: 'alice@edufy.com',
        password: 'password123',
      }),
    );

    expect(authClientProxy.send).toHaveBeenCalledWith('createUser', {
      email: 'alice@edufy.com',
      password: 'password123',
    });
    expect(result).toEqual({ jwtAccessToken: 'jwt-1' });
  });

  it('forwards login credentials to auth-api', async () => {
    authClientProxy.send.mockReturnValue(of({ jwtAccessToken: 'jwt-2' }));

    const result = await firstValueFrom(
      service.login({
        email: 'alice@edufy.com',
        password: 'password123',
      }),
    );

    expect(authClientProxy.send).toHaveBeenCalledWith('login', {
      email: 'alice@edufy.com',
      password: 'password123',
    });
    expect(result).toEqual({ jwtAccessToken: 'jwt-2' });
  });

  it('forwards selfAssignRole with sub and maps response to undefined', async () => {
    authClientProxy.send.mockReturnValue(of({ sub: 'sub-1', role: 'student' }));

    const result = await firstValueFrom(
      service.selfAssignRole('sub-1', { role: 'student' }),
    );

    expect(authClientProxy.send).toHaveBeenCalledWith('selfAssignRole', {
      sub: 'sub-1',
      role: 'student',
    });
    expect(result).toBeUndefined();
  });

  it('forwards createSupportAgent and maps response with name', async () => {
    authClientProxy.send.mockReturnValue(
      of({ sub: 'agent-1', email: 'agent@edufy.com', role: 'support_agent' }),
    );

    const result = await firstValueFrom(
      service.createSupportAgent({
        name: 'Agent Smith',
        email: 'agent@edufy.com',
        password: 'password123',
      }),
    );

    expect(authClientProxy.send).toHaveBeenCalledWith('createSupportAgent', {
      email: 'agent@edufy.com',
      password: 'password123',
    });
    expect(result).toEqual({
      id: 'agent-1',
      email: 'agent@edufy.com',
      name: 'Agent Smith',
    });
  });

  it('wraps upstream errors in RpcException', async () => {
    authClientProxy.send.mockReturnValue(
      throwError(() => ({ message: 'Invalid email or password', code: 401 })),
    );

    await expect(
      firstValueFrom(
        service.login({
          email: 'alice@edufy.com',
          password: 'wrong-password',
        }),
      ),
    ).rejects.toBeInstanceOf(RpcException);
  });
});
