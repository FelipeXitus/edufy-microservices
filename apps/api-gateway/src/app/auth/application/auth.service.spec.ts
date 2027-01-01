import { jest } from '@jest/globals';
import { RpcException } from '@nestjs/microservices';
import { Test, TestingModule } from '@nestjs/testing';
import { firstValueFrom, of, throwError } from 'rxjs';
import { AUTH_SERVICE } from '../auth.constants';
import { AuthService } from './auth.service';

describe('AuthService (api-gateway)', () => {
  let service: AuthService;
  let authClientProxy: { send: jest.Mock };

  beforeEach(async () => {
    authClientProxy = { send: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: AUTH_SERVICE,
          useValue: authClientProxy,
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('forwards auth_login credentials to auth-api', async () => {
    authClientProxy.send.mockReturnValue(of({ jwtAccessToken: 'jwt-token' }));

    const result = await firstValueFrom(
      service.login({
        email: 'alice@edufy.com',
        password: 'password123',
      }),
    );

    expect(authClientProxy.send).toHaveBeenCalledWith('auth_login', {
      email: 'alice@edufy.com',
      password: 'password123',
    });
    expect(result).toEqual({ jwtAccessToken: 'jwt-token' });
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
