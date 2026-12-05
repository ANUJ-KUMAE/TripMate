import { Test, type TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { type Request, type Response } from 'express';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { DatabaseService } from '@app/common';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { UserRoleCode } from '../../enums/user-role-code.enum.js';
import { UserStatus } from '../../enums/user-status.enum.js';
import {
  ACCESS_TOKEN_COOKIE,
  REFRESH_TOKEN_COOKIE,
} from '../../utils/cookie.util.js';
import { signJwt } from '../../utils/jwt.util.js';

describe('AuthController', () => {
  let authController: AuthController;
  const mockDatabaseService = {
    healthCheck: vi.fn().mockResolvedValue({ connected: true }),
    transaction: vi.fn(),
    query: vi.fn(),
  };
  const mockConfigService = {
    get: vi.fn((key: string) => {
      if (key === 'JWT_SECRET') return 'test-access-secret';
      if (key === 'JWT_REFRESH_SECRET') return 'test-refresh-secret';
      return undefined;
    }),
  };

  beforeAll(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        AuthService,
        {
          provide: DatabaseService,
          useValue: mockDatabaseService,
        },
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
      ],
    }).compile();

    authController = app.get<AuthController>(AuthController);
  }, 30000);

  beforeEach(() => {
    vi.clearAllMocks();
    mockDatabaseService.healthCheck.mockResolvedValue({ connected: true });
  });

  describe('root', () => {
    it('should return "Hello World!"', () => {
      expect(authController.getHello()).toBe('Hello World!');
    });
  });

  describe('health/db', () => {
    it('should report database health status', async () => {
      await expect(authController.checkDatabaseHealth()).resolves.toEqual({
        status: 'ok',
      });
    });
  });

  describe('auth endpoints', () => {
    it('registers a user on signup', async () => {
      const now = new Date();
      const mockClient = {
        query: vi
          .fn()
          .mockResolvedValueOnce({
            rows: [
              {
                id: 1,
                first_name: 'Anuj',
                last_name: 'Kumar',
                email: 'anuj@example.com',
                phone: null,
                password_hash: 'salt:hash',
                status: UserStatus.PENDING,
                email_verified_at: null,
                phone_verified_at: null,
                created_at: now,
                updated_at: now,
              },
            ],
          })
          .mockResolvedValueOnce({ rows: [{ id: 1 }] })
          .mockResolvedValueOnce({ rows: [] }),
      };
      mockDatabaseService.transaction.mockImplementation(
        async (fn: (client: typeof mockClient) => Promise<unknown>) => fn(mockClient),
      );

      const cookieMock = vi.fn();
      const clearCookieMock = vi.fn();
      const mockRes = {
        cookie: cookieMock,
        clearCookie: clearCookieMock,
      } as unknown as Response;

      const response = await authController.signup(
        {
          firstName: 'Anuj',
          lastName: 'Kumar',
          email: 'anuj@example.com',
          password: 'password123',
        },
        mockRes,
      );

      expect(response.user.email).toBe('anuj@example.com');
      expect(response.user.role).toBe(UserRoleCode.CUSTOMER);
      expect(response.tokens.accessToken).toBeTruthy();
      expect(response.tokens.refreshToken).toBeTruthy();
      expect(cookieMock).toHaveBeenCalledWith(
        ACCESS_TOKEN_COOKIE,
        response.tokens.accessToken,
        expect.objectContaining({ httpOnly: true, path: '/' }),
      );
      expect(cookieMock).toHaveBeenCalledWith(
        REFRESH_TOKEN_COOKIE,
        response.tokens.refreshToken,
        expect.objectContaining({ httpOnly: true, path: '/' }),
      );
    });

    it('clears auth cookies on logout', () => {
      const clearCookieMock = vi.fn();
      const mockRes = {
        clearCookie: clearCookieMock,
      } as unknown as Response;

      const result = authController.logout(mockRes);
      expect(result).toEqual({ success: true });
      expect(clearCookieMock).toHaveBeenCalledWith(
        ACCESS_TOKEN_COOKIE,
        expect.objectContaining({ httpOnly: true, path: '/' }),
      );
      expect(clearCookieMock).toHaveBeenCalledWith(
        REFRESH_TOKEN_COOKIE,
        expect.objectContaining({ httpOnly: true, path: '/' }),
      );
    });

    it('issues refreshed cookies on /auth/refresh', async () => {
      const now = new Date();
      const refreshToken = signJwt(
        {
          sub: 1,
          email: 'anuj@example.com',
          roles: [UserRoleCode.CUSTOMER],
          type: 'refresh',
        },
        'test-refresh-secret',
        60 * 60 * 24 * 7,
      );

      mockDatabaseService.query.mockResolvedValueOnce({
        rows: [
          {
            id: 1,
            first_name: 'Anuj',
            last_name: 'Kumar',
            email: 'anuj@example.com',
            phone: null,
            date_of_birth: null,
            gender: 'Male',
            password_hash: 'hash',
            status: UserStatus.ACTIVE,
            email_verified_at: now,
            phone_verified_at: null,
            created_at: now,
            updated_at: now,
            roles: [UserRoleCode.CUSTOMER],
          },
        ],
      });

      const cookieMock = vi.fn();
      const mockReq = {
        headers: {
          cookie: `${REFRESH_TOKEN_COOKIE}=${refreshToken}`,
        },
      } as unknown as Request;
      const mockRes = { cookie: cookieMock } as unknown as Response;

      const result = await authController.refresh(undefined, mockReq, mockRes);

      expect(result.user.gender).toBe('Male');
      expect(cookieMock).toHaveBeenCalledWith(
        ACCESS_TOKEN_COOKIE,
        result.tokens.accessToken,
        expect.objectContaining({ httpOnly: true, path: '/' }),
      );
      expect(cookieMock).toHaveBeenCalledWith(
        REFRESH_TOKEN_COOKIE,
        result.tokens.refreshToken,
        expect.objectContaining({ httpOnly: true, path: '/' }),
      );
    });
  });
});
