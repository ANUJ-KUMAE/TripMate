import { type Response } from 'express';
import { type AuthTokensDto } from '../dto/auth.dto.js';

export const ACCESS_TOKEN_COOKIE = 'tripmate_access_token';
export const REFRESH_TOKEN_COOKIE = 'tripmate_refresh_token';

/**
 * Parse raw HTTP `Cookie` header into a key-value map.
 */
export function parseCookies(cookieHeader?: string): Record<string, string> {
  if (!cookieHeader) {
    return {};
  }

  const cookies: Record<string, string> = {};
  for (const part of cookieHeader.split(';')) {
    const eqIndex = part.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = part.slice(0, eqIndex).trim();
    const rawValue = part.slice(eqIndex + 1).trim();
    if (!key) continue;
    try {
      cookies[key] = decodeURIComponent(rawValue);
    } catch {
      cookies[key] = rawValue;
    }
  }
  return cookies;
}

/**
 * Extract the access token from an Authorization Bearer header or HttpOnly cookie.
 */
export function extractAccessToken(
  authorization?: string,
  cookieHeader?: string,
): string | undefined {
  if (authorization?.startsWith('Bearer ')) {
    const bearerToken = authorization.slice(7).trim();
    if (bearerToken) {
      return bearerToken;
    }
  }

  const cookies = parseCookies(cookieHeader);
  return cookies[ACCESS_TOKEN_COOKIE] || undefined;
}

function baseCookieOptions() {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: isProd,
    path: '/',
  };
}

/**
 * Attach HttpOnly access and refresh token cookies to the Express response.
 */
export function setAuthCookies(
  res: Response,
  tokens: AuthTokensDto,
  accessMaxAgeSeconds: number,
  refreshMaxAgeSeconds: number,
): void {
  const base = baseCookieOptions();

  res.cookie(ACCESS_TOKEN_COOKIE, tokens.accessToken, {
    ...base,
    maxAge: accessMaxAgeSeconds * 1000,
  });

  res.cookie(REFRESH_TOKEN_COOKIE, tokens.refreshToken, {
    ...base,
    maxAge: refreshMaxAgeSeconds * 1000,
  });
}

/**
 * Clear auth token cookies from the browser.
 */
export function clearAuthCookies(res: Response): void {
  const base = baseCookieOptions();
  res.clearCookie(ACCESS_TOKEN_COOKIE, base);
  res.clearCookie(REFRESH_TOKEN_COOKIE, base);
}

