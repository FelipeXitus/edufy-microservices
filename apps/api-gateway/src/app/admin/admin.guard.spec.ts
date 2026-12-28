import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { AdminGuard } from './admin.guard';

describe('AdminGuard', () => {
  const adminKey = 'super-secret-admin-key';
  let guard: AdminGuard;

  const createContext = (
    headers: Record<string, string | string[] | undefined> = {},
  ): ExecutionContext =>
    ({
      switchToHttp: () => ({
        getRequest: () => ({ headers }),
      }),
    }) as unknown as ExecutionContext;

  beforeEach(() => {
    guard = new AdminGuard({ key: adminKey });
  });

  it('allows access when x-admin-key matches configured key', () => {
    const context = createContext({ 'x-admin-key': adminKey });
    expect(guard.canActivate(context)).toBe(true);
  });

  it('throws UnauthorizedException when x-admin-key is missing', () => {
    const context = createContext();
    expect(() => guard.canActivate(context)).toThrow(UnauthorizedException);
  });

  it('throws UnauthorizedException when x-admin-key is invalid', () => {
    const context = createContext({ 'x-admin-key': 'wrong-key' });
    expect(() => guard.canActivate(context)).toThrow(UnauthorizedException);
  });
});
