import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { ClientProxy, RpcException } from '@nestjs/microservices';
import {
  catchError,
  defaultIfEmpty,
  firstValueFrom,
  lastValueFrom,
  Observable,
  throwError,
  timeout,
} from 'rxjs';
import { Jwt } from '../../../libs/jwt/jwt';
import { CreateSupportAgentDto } from '../../admin/create-support-agent.dto';
import { AUTH_SERVICE } from '../../auth/auth.constants';
import { COURSES_TCP_SERVICE } from '../../courses/courses.constants';
import { ENROLLMENTS_SERVICE } from '../../enrollments/application/enrollments.service';
import { SUPPORT_SERVICE } from '../../support/support.constants';
import { UserEntity } from '../domain/user.entity';
import { SelfAssignRoleDto } from '../presentation/dto/self-assign-role.dto';
import { SignupUserResponseDto } from '../presentation/dto/signup-user-response.dto';
import { SignupUserDto } from '../presentation/dto/signup-user.dto';
import { UpdateUserDto } from '../presentation/dto/update-user.dto';
import { USERS_RMQ_SERVICE, USERS_TCP_SERVICE } from '../users.constants';

export interface AuthTokenResponse {
  jwtAccessToken: string;
}

export interface SupportAgentResponse {
  id: string;
  email: string;
  name: string;
}

export interface UserProfileResponse {
  id: string;
  name: string;
  email: string;
  role: string | null;
  biography?: string | null;
  interests?: string[] | unknown;
  profilePictureUrl?: string | null;
  resolvedTickets?: number;
}

function splitFullName(fullName: string): {
  firstName: string;
  lastName: string;
} {
  const trimmed = fullName.trim();
  const [firstName, ...rest] = trimmed.split(/\s+/);
  return {
    firstName: firstName || trimmed,
    lastName: rest.join(' ') || '',
  };
}

@Injectable()
export class UsersService {
  constructor(
    @Inject(AUTH_SERVICE) private readonly authClientProxy: ClientProxy,
    @Optional()
    @Inject(USERS_TCP_SERVICE)
    private readonly usersTcpClient?: ClientProxy,
    @Optional()
    @Inject(USERS_RMQ_SERVICE)
    private readonly usersRmqClient?: ClientProxy,
    @Optional()
    @Inject(COURSES_TCP_SERVICE)
    private readonly coursesTcpClient?: ClientProxy,
    @Optional()
    @Inject(ENROLLMENTS_SERVICE)
    private readonly enrollmentsClient?: ClientProxy,
    @Optional()
    @Inject(SUPPORT_SERVICE)
    private readonly supportClient?: ClientProxy,
  ) {}

  public async createUser(body: SignupUserDto): Promise<SignupUserResponseDto> {
    const response = await firstValueFrom(
      this.sendToClient<AuthTokenResponse>(
        this.authClientProxy,
        'createUser',
        {
          email: body.email,
          password: body.password,
        },
      ),
    );

    const { sub } = new Jwt<{ sub: string }>(response.jwtAccessToken).payload();

    if (this.usersRmqClient) {
      const { firstName, lastName } = splitFullName(body.name);
      await lastValueFrom(
        this.usersRmqClient
          .emit('user_created', {
            sub_id: sub,
            email: body.email,
            firstName,
            lastName,
          })
          .pipe(
            timeout(5000),
            defaultIfEmpty(undefined),
            catchError((err: string | object) =>
              throwError(() => new RpcException(err)),
            ),
          ),
      );
    }

    return {
      id: sub,
      name: body.name,
      email: body.email,
      jwtAccessToken: response.jwtAccessToken,
    };
  }

  public async selfAssignRole(
    sub: string,
    body: SelfAssignRoleDto,
  ): Promise<void> {
    await firstValueFrom(
      this.sendToClient<{ sub: string; role: string }>(
        this.authClientProxy,
        'selfAssignRole',
        {
          sub,
          role: body.role,
        },
      ),
    );

    if (this.usersRmqClient) {
      await this.emitToClient(this.usersRmqClient, 'user_role_assigned', {
        sub_id: sub,
        role: body.role,
      });
    }
  }

  public async createSupportAgent(
    dto: CreateSupportAgentDto,
  ): Promise<SupportAgentResponse> {
    const created = await firstValueFrom(
      this.sendToClient<{ sub: string; email: string; role: string }>(
        this.authClientProxy,
        'createSupportAgent',
        {
          email: dto.email,
          password: dto.password,
        },
      ),
    );

    if (this.usersRmqClient) {
      const { firstName, lastName } = splitFullName(dto.name);
      await this.emitToClient(this.usersRmqClient, 'user_created', {
        sub_id: created.sub,
        email: created.email,
        firstName,
        lastName,
        role: 'support_agent',
      });
    }

    return {
      id: created.sub,
      email: created.email,
      name: dto.name,
    };
  }

  public async getMe(sub: string): Promise<UserProfileResponse> {
    const user = await this.requireUserProfile(sub);
    const fullName = [user.firstName, user.lastName]
      .filter(Boolean)
      .join(' ')
      .trim();

    const response: UserProfileResponse = {
      id: user.sub_id,
      name: fullName,
      email: user.email,
      role: user.role ?? null,
      biography: user.biography,
      interests: user.interests,
      profilePictureUrl: user.profilePictureUrl,
    };

    if (user.role === 'support_agent' && this.supportClient) {
      response.resolvedTickets = await firstValueFrom(
        this.sendToClient<number>(
          this.supportClient,
          'count_resolved_tickets_by_agent',
          sub,
        ),
      );
    }

    return response;
  }

  public async updateMe(sub: string, body: UpdateUserDto): Promise<void> {
    if (!this.usersTcpClient) {
      throw new NotFoundException('Users service is not configured');
    }

    const payload: Record<string, unknown> = { sub_id: sub };
    if (body.name) {
      const { firstName, lastName } = splitFullName(body.name);
      payload.firstName = firstName;
      payload.lastName = lastName;
    }
    if (body.biography !== undefined) {
      payload.biography = body.biography;
    }
    if (body.interests !== undefined) {
      payload.interests = body.interests;
    }
    if (body.profilePictureUrl !== undefined) {
      payload.profilePictureUrl = body.profilePictureUrl;
    }

    await firstValueFrom(
      this.sendToClient(this.usersTcpClient, 'update_user', payload),
    );
  }

  public async getMyCourses(sub: string) {
    const user = await this.requireUserProfile(sub);

    if (user.role === 'instructor' && this.coursesTcpClient) {
      return firstValueFrom(
        this.sendToClient(this.coursesTcpClient, 'list_my_courses', sub),
      );
    }

    if (user.role === 'student' && this.enrollmentsClient) {
      return firstValueFrom(
        this.sendToClient(this.enrollmentsClient, 'list_my_enrollments', sub),
      );
    }

    throw new ForbiddenException(
      'Only students or instructors have access to owned courses',
    );
  }

  public async getMyPurchaseHistory(sub: string) {
    const user = await this.requireUserProfile(sub);
    if (user.role !== 'student') {
      throw new ForbiddenException('Only students can access purchase history');
    }
    if (!this.enrollmentsClient) {
      throw new NotFoundException('Enrollments service is not configured');
    }
    return firstValueFrom(
      this.sendToClient(this.enrollmentsClient, 'get_purchase_history', sub),
    );
  }

  public async getMyEnrollments(sub: string) {
    const user = await this.requireUserProfile(sub);
    if (user.role !== 'student') {
      throw new ForbiddenException('Only students can access enrollments');
    }
    if (!this.enrollmentsClient) {
      throw new NotFoundException('Enrollments service is not configured');
    }
    return firstValueFrom(
      this.sendToClient(this.enrollmentsClient, 'list_my_enrollments', sub),
    );
  }

  public async requireUserProfile(sub: string): Promise<UserEntity> {
    if (!this.usersTcpClient) {
      throw new NotFoundException('Users service is not configured');
    }

    const user = await firstValueFrom(
      this.sendToClient<UserEntity | null>(
        this.usersTcpClient,
        'getUserById',
        sub,
      ),
    );

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  private sendToClient<TResponse>(
    client: ClientProxy,
    pattern: string,
    payload: unknown,
  ): Observable<TResponse> {
    return client.send<TResponse>(pattern, payload).pipe(
      timeout(5000),
      catchError((err: string | object) => {
        return throwError(() => new RpcException(err));
      }),
    );
  }

  private async emitToClient(
    client: ClientProxy,
    pattern: string,
    payload: unknown,
  ): Promise<void> {
    await lastValueFrom(
      client.emit(pattern, payload).pipe(
        timeout(5000),
        defaultIfEmpty(undefined),
        catchError((err: string | object) => {
          return throwError(() => new RpcException(err));
        }),
      ),
    );
  }
}
