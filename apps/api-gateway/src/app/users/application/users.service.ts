import { Inject, Injectable } from '@nestjs/common';
import { ClientProxy, RpcException } from '@nestjs/microservices';
import { catchError, map, Observable, throwError, timeout } from 'rxjs';
import { AUTH_SERVICE } from '../../auth/auth.constants';
import { CreateSupportAgentDto } from '../../admin/create-support-agent.dto';
import { LoginDto } from '../presentation/dto/login.dto';
import { SelfAssignRoleDto } from '../presentation/dto/self-assign-role.dto';
import { SignupUserDto } from '../presentation/dto/signup-user.dto';

export interface AuthTokenResponse {
  jwtAccessToken: string;
}

export interface SupportAgentResponse {
  id: string;
  email: string;
  name: string;
}

@Injectable()
export class UsersService {
  constructor(
    @Inject(AUTH_SERVICE) private readonly authClientProxy: ClientProxy,
  ) {}

  public createUser(body: SignupUserDto): Observable<AuthTokenResponse> {
    return this.sendToAuth<AuthTokenResponse>('createUser', {
      email: body.email,
      password: body.password,
    });
  }

  public login(body: LoginDto): Observable<AuthTokenResponse> {
    return this.sendToAuth<AuthTokenResponse>('login', {
      email: body.email,
      password: body.password,
    });
  }

  public selfAssignRole(
    sub: string,
    body: SelfAssignRoleDto,
  ): Observable<void> {
    return this.sendToAuth<{ sub: string; role: string }>('selfAssignRole', {
      sub,
      role: body.role,
    }).pipe(map(() => undefined));
  }

  public createSupportAgent(
    dto: CreateSupportAgentDto,
  ): Observable<SupportAgentResponse> {
    return this.sendToAuth<{ sub: string; email: string; role: string }>(
      'createSupportAgent',
      {
        email: dto.email,
        password: dto.password,
      },
    ).pipe(
      map((created) => ({
        id: created.sub,
        email: created.email,
        name: dto.name,
      })),
    );
  }

  private sendToAuth<TResponse>(
    pattern: string,
    payload: unknown,
  ): Observable<TResponse> {
    return this.authClientProxy.send<TResponse>(pattern, payload).pipe(
      timeout(5000),
      catchError((err: string | object) => {
        return throwError(() => new RpcException(err));
      }),
    );
  }
}
