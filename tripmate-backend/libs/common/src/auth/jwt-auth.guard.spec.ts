import { type ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { type ConfigService } from '@nestjs/config';
import { describe, expect, it, vi } from 'vitest';
import {
  ACCESS_TOKEN_COOKIE,
  REFRESH_TOKEN_COOKIE,
  signJwt,
  verifyJwt,
} from './auth-token.util.js';
import { type AuthenticatedRequest, JwtAuthGuard } from './jwt-auth.guard.js';

function createContext(headers: Record<string, string | undefined>): {
  context: ExecutionContext;
  request: AuthenticatedRequest;
  cookieMock: ReturnType<typeof vi.fn>;
} {
  const request = { headers } as unknown as AuthenticatedRequest;
  const cookieMock = vi.fn();
  const response = { cookie: cookieMock };
  const context = {
    switchToHttp: () => ({
      getRequest: () => request,
      getResponse: () => response,
    }),
  } as unknown as ExecutionContext;
  return { context, request, cookieMock };
}

describe('JwtAuthGuard', () => {
  const secret = 'guard-test-secret';
  const refreshSecret = 'guard-test-refresh-secret';
  const mockConfigService = {
    get: (key: string) => {
      if (key === 'JWT_SECRET') return secret;
      if (key === 'JWT_REFRESH_SECRET') return refreshSecret;
      return undefined;
    },
  } as unknown as ConfigService;

  const guard = new JwtAuthGuard(mockConfigService);

  it('authenticates valid Bearer token and attaches request.user', () => {
    const token = signJwt(
      { sub: 7, email: 'anuj@example.com', roles: ['customer'], type: 'access' },
      secret,
      900,
    );
    const { context, request } = createContext({
      authorization: `Bearer ${token}`,
    });

    expect(guard.canActivate(context)).toBe(true);
    expect(request.user).toEqual({
      id: 7,
      email: 'anuj@example.com',
      roles: ['customer'],
    });
  });

  it('authenticates valid HttpOnly access token cookie', () => {
    const token = signJwt(
      { sub: 12, email: 'host@example.com', roles: ['partner_hotel'], type: 'access' },
      secret,
      900,
    );
    const { context, request } = createContext({
      cookie: `${ACCESS_TOKEN_COOKIE}=${encodeURIComponent(token)}`,
    });

    expect(guard.canActivate(context)).toBe(true);
    expect(request.user?.id).toBe(12);
    expect(request.user?.roles).toEqual(['partner_hotel']);
  });

  it('throws UnauthorizedException when token is missing', () => {
    const { context } = createContext({});
    expect(() => guard.canActivate(context)).toThrow(UnauthorizedException);
  });

  it('throws UnauthorizedException for refresh token or invalid signature', () => {
    const refreshToken = signJwt(
      { sub: 7, email: 'anuj@example.com', roles: ['customer'], type: 'refresh' },
      secret,
      900,
    );
    const { context: refreshCtx } = createContext({
      authorization: `Bearer ${refreshToken}`,
    });
    expect(() => guard.canActivate(refreshCtx)).toThrow(UnauthorizedException);

    const { context: badSigCtx } = createContext({
      authorization: 'Bearer invalid.token.signature',
    });
    expect(() => guard.canActivate(badSigCtx)).toThrow(UnauthorizedException);
  });

  it('auto-refreshes tripmate_access_token cookie when within last 5 min of 1hr expiry (after 55 min)', () => {
    const nearExpiryToken = signJwt(
      { sub: 19, email: 'anuj@example.com', roles: ['customer'], type: 'access' },
      secret,
      240,
    );
    const { context, request, cookieMock } = createContext({
      cookie: `${ACCESS_TOKEN_COOKIE}=${encodeURIComponent(nearExpiryToken)}`,
    });

    expect(guard.canActivate(context)).toBe(true);
    expect(request.user?.id).toBe(19);
    expect(cookieMock).toHaveBeenCalledTimes(1);

    const [cookieName, newToken, cookieOptions] = cookieMock.mock.calls[0] as [
      string,
      string,
      { httpOnly: boolean; maxAge: number },
    ];
    expect(cookieName).toBe(ACCESS_TOKEN_COOKIE);
    expect(cookieOptions).toEqual(
      expect.objectContaining({ httpOnly: true, maxAge: 3600 * 1000 }),
    );
    const decoded = verifyJwt(newToken, secret);
    expect(decoded?.sub).toBe(19);
    expect(decoded && decoded.exp - decoded.iat).toBe(3600);
  });

  it('does not reissue cookie when access token still has > 5 min remaining', () => {
    const freshToken = signJwt(
      { sub: 21, email: 'fresh@example.com', roles: ['customer'], type: 'access' },
      secret,
      3500,
    );
    const { context, cookieMock } = createContext({
      cookie: `${ACCESS_TOKEN_COOKIE}=${encodeURIComponent(freshToken)}`,
    });

    expect(guard.canActivate(context)).toBe(true);
    expect(cookieMock).not.toHaveBeenCalled();
  });

  it('auto-refreshes tripmate_access_token cookie from valid refresh cookie if access cookie expired', () => {
    const expiredAccessToken = signJwt(
      { sub: 33, email: 'anuj@example.com', roles: ['customer'], type: 'access' },
      secret,
      -60,
    );
    const validRefreshToken = signJwt(
      { sub: 33, email: 'anuj@example.com', roles: ['customer'], type: 'refresh' },
      refreshSecret,
      60 * 60 * 24,
    );

    const { context, request, cookieMock } = createContext({
      cookie: `${ACCESS_TOKEN_COOKIE}=${encodeURIComponent(expiredAccessToken)}; ${REFRESH_TOKEN_COOKIE}=${encodeURIComponent(validRefreshToken)}`,
    });

    expect(guard.canActivate(context)).toBe(true);
    expect(request.user?.id).toBe(33);
    expect(cookieMock).toHaveBeenCalledWith(
      ACCESS_TOKEN_COOKIE,
      expect.any(String),
      expect.objectContaining({ httpOnly: true, maxAge: 3600 * 1000 }),
    );
  });
});

