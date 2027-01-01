import { jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { of } from 'rxjs';
import { UsersService } from '../application/users.service';
import { UsersController } from './users.controller';

describe('UsersController (api-gateway)', () => {
  let controller: UsersController;
  let usersService: jest.Mocked<
    Pick<UsersService, 'createUser' | 'selfAssignRole'>
  >;

  beforeEach(async () => {
    usersService = {
      createUser: jest.fn(),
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

  it('delegates createUser to usersService', async () => {
    const created = {
      id: 'sub-1',
      name: 'Alice',
      email: 'alice@edufy.com',
      jwtAccessToken: 'token',
    };
    usersService.createUser.mockResolvedValue(created);

    const dto = {
      name: 'Alice',
      email: 'alice@edufy.com',
      password: 'password123',
    };
    await expect(controller.createUser(dto)).resolves.toEqual(created);
    expect(usersService.createUser).toHaveBeenCalledWith(dto);
  });

  it('delegates selfAssignRole with current user sub', () => {
    const observable = of(undefined);
    usersService.selfAssignRole.mockReturnValue(observable);

    const dto = { role: 'student' as const };
    expect(controller.selfAssignRole('sub-1', dto)).toBe(observable);
    expect(usersService.selfAssignRole).toHaveBeenCalledWith('sub-1', dto);
  });
});
