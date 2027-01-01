import { jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { UsersService } from '../application/users.service';
import { UsersController } from './users.controller';

describe('UsersController (auth-api)', () => {
  let controller: UsersController;
  let usersService: jest.Mocked<
    Pick<
      UsersService,
      'signup' | 'login' | 'selfAssignRole' | 'createSupportAgent'
    >
  >;

  beforeEach(async () => {
    usersService = {
      signup: jest.fn(),
      login: jest.fn(),
      selfAssignRole: jest.fn(),
      createSupportAgent: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [
        {
          provide: UsersService,
          useValue: usersService,
        },
      ],
    }).compile();

    controller = module.get<UsersController>(UsersController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('delegates createUser to usersService.signup', async () => {
    usersService.signup.mockResolvedValue({ jwtAccessToken: 'token' });

    const dto = { email: 'a@edufy.com', password: 'password123' };
    await expect(controller.create(dto)).resolves.toEqual({
      jwtAccessToken: 'token',
    });
    expect(usersService.signup).toHaveBeenCalledWith(dto);
  });

  it('delegates auth_login to usersService.login', async () => {
    usersService.login.mockResolvedValue({ jwtAccessToken: 'token' });

    const dto = { email: 'a@edufy.com', password: 'password123' };
    await expect(controller.authLogin(dto)).resolves.toEqual({
      jwtAccessToken: 'token',
    });
    expect(usersService.login).toHaveBeenCalledWith(dto);
  });

  it('delegates selfAssignRole to usersService.selfAssignRole', async () => {
    usersService.selfAssignRole.mockResolvedValue({
      sub: 'user-1',
      role: 'student',
    });

    const dto = { sub: 'user-1', role: 'student' as const };
    await expect(controller.selfAssignRole(dto)).resolves.toEqual({
      sub: 'user-1',
      role: 'student',
    });
    expect(usersService.selfAssignRole).toHaveBeenCalledWith(dto);
  });

  it('delegates createSupportAgent to usersService.createSupportAgent', async () => {
    usersService.createSupportAgent.mockResolvedValue({
      sub: 'agent-1',
      email: 'agent@edufy.com',
      role: 'support_agent',
    });

    const dto = { email: 'agent@edufy.com', password: 'password123' };
    await expect(controller.createSupportAgent(dto)).resolves.toEqual({
      sub: 'agent-1',
      email: 'agent@edufy.com',
      role: 'support_agent',
    });
    expect(usersService.createSupportAgent).toHaveBeenCalledWith(dto);
  });
});
