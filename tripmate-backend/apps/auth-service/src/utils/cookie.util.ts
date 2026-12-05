import { type Response } from 'express';
import {
  ACCESS_TOKEN_COOKIE,
  REFRESH_TOKEN_COOKIE,
  extractAccessToken,
  getAuthCookieBaseOptions,
  parseCookies,
  setAccessTokenCookie,
} from '@app/common';
import { type AuthTokensDto } from '../modules/auth/dto/auth.dto.js';

export {
  ACCESS_TOKEN_COOKIE,
  REFRESH_TOKEN_COOKIE,
  extractAccessToken,
  parseCookies,
};

/**
 * Attach HttpOnly access and refresh token cookies to the Express response.
 */
export function setAuthCookies(
  res: Response,
  tokens: AuthTokensDto,
  accessMaxAgeSeconds: number,
  refreshMaxAgeSeconds: number,
): void {
  const base = getAuthCookieBaseOptions();

  setAccessTokenCookie(res, tokens.accessToken, accessMaxAgeSeconds);

  res.cookie(REFRESH_TOKEN_COOKIE, tokens.refreshToken, {
    ...base,
    maxAge: refreshMaxAgeSeconds * 1000,
  });
}

/**
 * Clear auth token cookies from the browser.
 */
export function clearAuthCookies(res: Response): void {
  const base = getAuthCookieBaseOptions();
  res.clearCookie(ACCESS_TOKEN_COOKIE, base);
  res.clearCookie(REFRESH_TOKEN_COOKIE, base);
}
