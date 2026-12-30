import { Inject, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { RpcException } from '@nestjs/microservices';
import argon2 from 'argon2';
import { Jwt } from '../../../libs/jwt/jwt';
import { UserEntity } from '../domain/user.entity';
import {
  type IUserRepository,
  UserRepository,
} from '../domain/user.repository';
import { UserRole, type UserRoleEnum } from '../domain/user.role';
import { CreateSupportAgentDto } from '../presentation/dto/create-support-agent.dto';
import { LoginDto } from '../presentation/dto/login.dto';
import { SelfAssignRoleDto } from '../presentation/dto/self-assign-role.dto';
import { SignupUserDto } from '../presentation/dto/signup-user.dto';

export interface CreateUserCommand {
  email: string;
  password: string;
  role?: UserRoleEnum | null;
}

export interface AuthTokenResponse {
  jwtAccessToken: string;
}

export interface SupportAgentCreatedResponse {
  sub: string;
  email: string;
  role: UserRoleEnum;
}

export interface SelfAssignRoleResponse {
  sub: string;
  role: 'student' | 'instructor';
}

@Injectable()
export class UsersService {
  constructor(
    private readonly jwtService: JwtService,
    @Inject(UserRepository)
    private readonly userRepository: IUserRepository,
  ) {}

  public async signup(
    signupUserDto: SignupUserDto,
  ): Promise<AuthTokenResponse> {
    const newUser = await this.createUser({
      email: signupUserDto.email,
      password: signupUserDto.password,
    });

    return {
      jwtAccessToken: this.signJwtToken(newUser).toString(),
    };
  }

  public async login(credentials: LoginDto): Promise<AuthTokenResponse> {
    const user = await this.userRepository.findOneByEmail(credentials.email);
    if (!user) {
      throw new RpcException({
        message: 'Invalid email or password',
        code: 401,
      });
    }

    const passMatch = await argon2.verify(user.password, credentials.password);
    if (!passMatch) {
      throw new RpcException({
        message: 'Invalid email or password',
        code: 401,
      });
    }

    return {
      jwtAccessToken: this.signJwtToken(user).toString(),
    };
  }

  public async selfAssignRole(
    dto: SelfAssignRoleDto,
  ): Promise<SelfAssignRoleResponse> {
    const user = await this.userRepository.findOneById(dto.sub);
    if (!user) {
      throw new RpcException({
        message: 'User not found',
        code: 404,
      });
    }

    if (user.role) {
      throw new RpcException({
        message: `User already has a "${user.role}" role assigned`,
        code: 409,
      });
    }

    user.role = dto.role;
    await this.userRepository.save(user);

    return {
      sub: user.sub,
      role: dto.role,
    };
  }

  public async createSupportAgent(
    dto: CreateSupportAgentDto,
  ): Promise<SupportAgentCreatedResponse> {
    const newUser = await this.createUser({
      email: dto.email,
      password: dto.password,
      role: UserRole.SupportAgent,
    });

    return {
      sub: newUser.sub,
      email: newUser.email,
      role: UserRole.SupportAgent,
    };
  }

  public async validateUserExistsAndRole(
    subId: string,
  ): Promise<{ sub_id: string; email: string; role: UserRoleEnum | null } | null> {
    const user = await this.userRepository.findOneById(subId);
    if (!user) {
      return null;
    }
    return {
      sub_id: user.sub,
      email: user.email,
      role: user.role,
    };
  }

  public async createUser(command: CreateUserCommand): Promise<UserEntity> {
    const userExists = await this.userRepository.findOneByEmail(command.email);
    if (userExists) {
      throw new RpcException({
        message: 'Email already in use',
        code: 409,
      });
    }

    const newUser = UserEntity.create({
      email: command.email,
      password: await argon2.hash(command.password),
      role: command.role ?? null,
    });

    await this.userRepository.save(newUser);
    return newUser;
  }

  public signJwtToken(user: UserEntity): Jwt<{ sub: string }> {
    return new Jwt<{ sub: string }>(this.jwtService.sign({ sub: user.sub }));
  }
}
