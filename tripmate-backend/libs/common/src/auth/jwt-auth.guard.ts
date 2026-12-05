import {
  Injectable,
  Optional,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { type Request, type Response } from 'express';
import {
  DEFAULT_ACCESS_TOKEN_TTL_SECONDS,
  DEFAULT_AUTO_REFRESH_WINDOW_SECONDS,
  type AuthenticatedUser,
  type JwtPayload,
  extractAccessToken,
  extractRefreshToken,
  setAccessTokenCookie,
  signJwt,
  verifyJwt,
  verifyJwtDetailed,
} from './auth-token.util.js';

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(@Optional() private readonly configService?: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const http = context.switchToHttp();
    const request = http.getRequest<AuthenticatedRequest>();
    const response =
      typeof http.getResponse === 'function'
        ? http.getResponse<Response | undefined>()
        : undefined;

    const accessSecret = this.getSetting(
      'JWT_SECRET',
      'tripmate-dev-access-secret',
    );
    const refreshSecret = this.getSetting(
      'JWT_REFRESH_SECRET',
      'tripmate-dev-refresh-secret',
    );
    const accessTtl = this.getNumericSetting(
      'JWT_ACCESS_EXPIRES_IN',
      DEFAULT_ACCESS_TOKEN_TTL_SECONDS,
    );
    const refreshWindow = this.getNumericSetting(
      'JWT_AUTO_REFRESH_WINDOW_SECONDS',
      DEFAULT_AUTO_REFRESH_WINDOW_SECONDS,
    );

    const token = extractAccessToken(
      request.headers.authorization,
      request.headers.cookie,
    );

    if (token) {
      const verified = verifyJwtDetailed(token, accessSecret);
      if (!verified || verified.payload.type !== 'access') {
        throw new UnauthorizedException('Invalid or expired access token');
      }

      if (!verified.expired) {
        const user = this.toAuthenticatedUser(verified.payload);
        request.user = user;

        // Auto-refresh on the backend once the token enters the final window (e.g. >= 55 min of 1 hr)
        const remainingSeconds =
          verified.payload.exp - Math.floor(Date.now() / 1000);
        if (remainingSeconds <= refreshWindow) {
          this.issueRefreshedAccessCookie(
            response,
            user,
            accessSecret,
            accessTtl,
          );
        }

        return true;
      }

      // Access token expired: transparently auto-refresh if a valid refresh cookie is present
      const refreshedUser = this.tryRefreshFromCookie(
        request,
        response,
        accessSecret,
        refreshSecret,
        accessTtl,
      );
      if (!refreshedUser) {
        throw new UnauthorizedException('Invalid or expired access token');
      }

      request.user = refreshedUser;
      return true;
    }

    // No access token sent (e.g. browser cleared expired 1hr cookie): try refresh cookie
    const refreshedUser = this.tryRefreshFromCookie(
      request,
      response,
      accessSecret,
      refreshSecret,
      accessTtl,
    );
    if (!refreshedUser) {
      throw new UnauthorizedException('Authentication required');
    }

    request.user = refreshedUser;
    return true;
  }

  private tryRefreshFromCookie(
    request: AuthenticatedRequest,
    response: Response | undefined,
    accessSecret: string,
    refreshSecret: string,
    accessTtl: number,
  ): AuthenticatedUser | null {
    const refreshToken = extractRefreshToken(request.headers.cookie);
    if (!refreshToken) {
      return null;
    }

    const refreshPayload = verifyJwt(refreshToken, refreshSecret);
    if (!refreshPayload || refreshPayload.type !== 'refresh') {
      return null;
    }

    const user = this.toAuthenticatedUser(refreshPayload);
    this.issueRefreshedAccessCookie(response, user, accessSecret, accessTtl);
    return user;
  }

  private issueRefreshedAccessCookie(
    response: Response | undefined,
    user: AuthenticatedUser,
    accessSecret: string,
    accessTtl: number,
  ): void {
    const nextToken = signJwt(
      { sub: user.id, email: user.email, roles: user.roles, type: 'access' },
      accessSecret,
      accessTtl,
    );
    setAccessTokenCookie(response, nextToken, accessTtl);
  }

  private toAuthenticatedUser(payload: JwtPayload): AuthenticatedUser {
    const userId = Number(payload.sub);
    if (!Number.isInteger(userId) || userId <= 0) {
      throw new UnauthorizedException('Invalid token subject');
    }
    return {
      id: userId,
      email: payload.email,
      roles: Array.isArray(payload.roles) ? payload.roles : [],
    };
  }

  private getSetting(key: string, fallback: string): string {
    return this.configService?.get<string>(key) ?? process.env[key] ?? fallback;
  }

  private getNumericSetting(key: string, fallback: number): number {
    const raw = Number(this.configService?.get<string>(key) ?? process.env[key]);
    return Number.isFinite(raw) && raw > 0 ? raw : fallback;
  }
}

