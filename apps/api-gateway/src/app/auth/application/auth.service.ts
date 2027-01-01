import { Inject, Injectable } from '@nestjs/common';
import { ClientProxy, RpcException } from '@nestjs/microservices';
import { catchError, Observable, throwError, timeout } from 'rxjs';
import { AUTH_SERVICE } from 'src/app/auth/auth.constants';
import { LoginDto } from 'src/app/auth/presentation/dto/login.dto';
import { AuthTokenResponse } from 'src/app/users/application/users.service';

@Injectable()
export class AuthService {
  constructor(
    @Inject(AUTH_SERVICE) private readonly authClientProxy: ClientProxy,
  ) {}

  public login(loginDto: LoginDto): Observable<AuthTokenResponse> {
    return this.authClientProxy
      .send<AuthTokenResponse>('auth_login', loginDto)
      .pipe(
        timeout(5000),
        catchError((err: string | object) => {
          return throwError(() => new RpcException(err));
        }),
      );
  }
}
