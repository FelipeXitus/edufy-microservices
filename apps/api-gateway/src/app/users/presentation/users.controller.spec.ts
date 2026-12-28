import { jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { of } from 'rxjs';
import { UsersService } from '../application/users.service';
import { UsersController } from './users.controller';

describe('UsersController (api-gateway)', () => {
  let controller: UsersController;
  let usersService: jest.Mocked<
    Pick<UsersService, 'createUser' | 'login' | 'selfAssignRole'>
  >;

  beforeEach(async () => {
    usersService = {
      createUser: jest.fn(),
      login: jest.fn(),
      selfAssignRole: jest.fn(),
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

  it('delegates createUser to usersService', () => {
    const observable = of({ jwtAccessToken: 'token' });
    usersService.createUser.mockReturnValue(observable);

    const dto = {
      name: 'Alice',
      email: 'alice@edufy.com',
      password: 'password123',
    };
    expect(controller.createUser(dto)).toBe(observable);
    expect(usersService.createUser).toHaveBeenCalledWith(dto);
  });

  it('delegates login to usersService', () => {
    const observable = of({ jwtAccessToken: 'token' });
    usersService.login.mockReturnValue(observable);

    const dto = { email: 'alice@edufy.com', password: 'password123' };
    expect(controller.login(dto)).toBe(observable);
    expect(usersService.login).toHaveBeenCalledWith(dto);
  });

  it('delegates selfAssignRole with current user sub', () => {
    const observable = of(undefined);
    usersService.selfAssignRole.mockReturnValue(observable);

    const dto = { role: 'student' as const };
    expect(controller.selfAssignRole('sub-1', dto)).toBe(observable);
    expect(usersService.selfAssignRole).toHaveBeenCalledWith('sub-1', dto);
  });
});
