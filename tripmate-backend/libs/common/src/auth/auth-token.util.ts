import { createHmac, timingSafeEqual } from 'node:crypto';
import { type Response } from 'express';

export const ACCESS_TOKEN_COOKIE = 'tripmate_access_token';
export const REFRESH_TOKEN_COOKIE = 'tripmate_refresh_token';
export const DEFAULT_ACCESS_TOKEN_TTL_SECONDS = 3600;
export const DEFAULT_AUTO_REFRESH_WINDOW_SECONDS = 300;

export interface JwtPayload {
  sub: number | string;
  email: string;
  roles: string[];
  type: 'access' | 'refresh';
  iat: number;
  exp: number;
}

export interface AuthenticatedUser {
  id: number;
  email: string;
  roles: string[];
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');
}

/**
 * Sign an HS256 JWT token using Node's built-in crypto module.
 */
export function signJwt(
  payload: Omit<JwtPayload, 'iat' | 'exp'>,
  secret: string,
  expiresInSeconds: number,
): string {
  const now = Math.floor(Date.now() / 1000);
  const fullPayload: JwtPayload = {
    ...payload,
    iat: now,
    exp: now + expiresInSeconds,
  };

  const headerEncoded = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payloadEncoded = base64UrlEncode(JSON.stringify(fullPayload));
  const signingInput = `${headerEncoded}.${payloadEncoded}`;

  const signature = createHmac('sha256', secret)
    .update(signingInput)
    .digest('base64')
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');

  return `${signingInput}.${signature}`;
}

export interface VerifiedJwtResult {
  payload: JwtPayload;
  expired: boolean;
}

/**
 * Verify an HS256 JWT signature and report whether the token is expired.
 */
export function verifyJwtDetailed(
  token: string,
  secret: string,
): VerifiedJwtResult | null {
  const parts = token.split('.');
  if (parts.length !== 3) {
    return null;
  }

  const [headerEncoded, payloadEncoded, signatureEncoded] = parts;
  const signingInput = `${headerEncoded}.${payloadEncoded}`;
  const expectedSig = createHmac('sha256', secret)
    .update(signingInput)
    .digest('base64')
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');

  const actualBuf = Buffer.from(signatureEncoded);
  const expectedBuf = Buffer.from(expectedSig);
  if (
    actualBuf.length !== expectedBuf.length ||
    !timingSafeEqual(actualBuf, expectedBuf)
  ) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(payloadEncoded, 'base64url').toString('utf8'),
    ) as JwtPayload;
    if (typeof payload.exp !== 'number') {
      return null;
    }
    const now = Math.floor(Date.now() / 1000);
    return {
      payload,
      expired: payload.exp < now,
    };
  } catch {
    return null;
  }
}

/**
 * Verify an HS256 JWT token signature and expiration.
 */
export function verifyJwt(token: string, secret: string): JwtPayload | null {
  const verified = verifyJwtDetailed(token, secret);
  if (!verified || verified.expired) {
    return null;
  }
  return verified.payload;
}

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

/**
 * Extract the refresh token from the incoming HttpOnly cookie header.
 */
export function extractRefreshToken(cookieHeader?: string): string | undefined {
  const cookies = parseCookies(cookieHeader);
  return cookies[REFRESH_TOKEN_COOKIE] || undefined;
}

/**
 * Shared HttpOnly cookie options used across auth endpoints and backend auto-refresh.
 */
export function getAuthCookieBaseOptions() {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: isProd,
    path: '/',
  };
}

/**
 * Attach the HttpOnly access token cookie on an Express response.
 */
export function setAccessTokenCookie(
  res: Response | undefined,
  accessToken: string,
  maxAgeSeconds: number = DEFAULT_ACCESS_TOKEN_TTL_SECONDS,
): void {
  if (typeof res?.cookie !== 'function') {
    return;
  }
  res.cookie(ACCESS_TOKEN_COOKIE, accessToken, {
    ...getAuthCookieBaseOptions(),
    maxAge: maxAgeSeconds * 1000,
  });
}

