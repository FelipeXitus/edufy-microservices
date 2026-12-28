import { JwtModule, JwtService } from '@nestjs/jwt';
import { RpcException } from '@nestjs/microservices';
import { Test, TestingModule } from '@nestjs/testing';
import { UserRepository } from '../domain/user.repository';
import { UserRole } from '../domain/user.role';
import { InMemoryUserRepository } from '../infrastructure/in-memory.user.repository';
import { UsersService } from './users.service';

describe('UsersService (auth-api)', () => {
  let service: UsersService;
  let jwtService: JwtService;
  let userRepository: InMemoryUserRepository;

  beforeEach(async () => {
    userRepository = new InMemoryUserRepository();

    const module: TestingModule = await Test.createTestingModule({
      imports: [
        JwtModule.register({
          secret: 'test-jwt-secret',
          signOptions: { expiresIn: '1h' },
        }),
      ],
      providers: [
        UsersService,
        {
          provide: UserRepository,
          useValue: userRepository,
        },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
    jwtService = module.get<JwtService>(JwtService);
  });

  describe('signup', () => {
    it('creates a user with hashed password and returns a valid JWT', async () => {
      const result = await service.signup({
        name: 'Alice',
        email: 'alice@edufy.com',
        password: 'password123',
        role: UserRole.SupportAgent,
      });

      expect(result.jwtAccessToken).toBeDefined();

      const payload = jwtService.verify<{ sub: string }>(result.jwtAccessToken);
      const savedUser = await userRepository.findOneByEmail('alice@edufy.com');

      expect(savedUser).not.toBeNull();
      expect(payload.sub).toBe(savedUser?.sub);
      expect(savedUser?.password).not.toBe('password123');
      expect(savedUser?.role).toBeNull();
    });

    it('throws 409 RpcException when email is already in use', async () => {
      await service.signup({
        email: 'alice@edufy.com',
        password: 'password123',
      });

      await expect(
        service.signup({
          email: 'alice@edufy.com',
          password: 'password123',
        }),
      ).rejects.toMatchObject(
        new RpcException({ message: 'Email already in use', code: 409 }),
      );
    });
  });

  describe('login', () => {
    it('returns a valid JWT for valid credentials', async () => {
      await service.signup({
        email: 'bob@edufy.com',
        password: 'password123',
      });

      const result = await service.login({
        email: 'bob@edufy.com',
        password: 'password123',
      });

      const payload = jwtService.verify<{ sub: string }>(result.jwtAccessToken);
      const savedUser = await userRepository.findOneByEmail('bob@edufy.com');

      expect(payload.sub).toBe(savedUser?.sub);
    });

    it('throws 401 RpcException when email does not exist', async () => {
      await expect(
        service.login({
          email: 'unknown@edufy.com',
          password: 'password123',
        }),
      ).rejects.toMatchObject(
        new RpcException({ message: 'Invalid email or password', code: 401 }),
      );
    });

    it('throws 401 RpcException when password is incorrect', async () => {
      await service.signup({
        email: 'bob@edufy.com',
        password: 'password123',
      });

      await expect(
        service.login({
          email: 'bob@edufy.com',
          password: 'wrong-password',
        }),
      ).rejects.toMatchObject(
        new RpcException({ message: 'Invalid email or password', code: 401 }),
      );
    });
  });

  describe('selfAssignRole', () => {
    it('assigns role when user has no role yet', async () => {
      await service.signup({
        email: 'student@edufy.com',
        password: 'password123',
      });
      const user = await userRepository.findOneByEmail('student@edufy.com');

      const result = await service.selfAssignRole({
        sub: user!.sub,
        role: 'student',
      });

      expect(result).toEqual({ sub: user!.sub, role: 'student' });

      const updated = await userRepository.findOneById(user!.sub);
      expect(updated?.role).toBe('student');
    });

    it('throws 409 RpcException when user already has a role', async () => {
      await service.signup({
        email: 'instructor@edufy.com',
        password: 'password123',
      });
      const user = await userRepository.findOneByEmail('instructor@edufy.com');

      await service.selfAssignRole({
        sub: user!.sub,
        role: 'instructor',
      });

      await expect(
        service.selfAssignRole({
          sub: user!.sub,
          role: 'student',
        }),
      ).rejects.toMatchObject(
        new RpcException({
          message: 'User already has a "instructor" role assigned',
          code: 409,
        }),
      );
    });

    it('throws 404 RpcException when user does not exist', async () => {
      await expect(
        service.selfAssignRole({
          sub: '00000000-0000-0000-0000-000000000000',
          role: 'student',
        }),
      ).rejects.toMatchObject(
        new RpcException({ message: 'User not found', code: 404 }),
      );
    });
  });

  describe('createSupportAgent', () => {
    it('creates a user with support_agent role', async () => {
      const result = await service.createSupportAgent({
        email: 'agent@edufy.com',
        password: 'password123',
      });

      expect(result.email).toBe('agent@edufy.com');
      expect(result.role).toBe(UserRole.SupportAgent);

      const saved = await userRepository.findOneById(result.sub);
      expect(saved?.role).toBe(UserRole.SupportAgent);
    });
  });
});
