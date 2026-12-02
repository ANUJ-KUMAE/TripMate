import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { type Response } from 'express';
import { vi } from 'vitest';
import { DatabaseService } from '@app/common';
import { AuthServiceController } from './auth-service.controller.js';
import { AuthServiceService } from './auth-service.service.js';
import { UserRoleCode } from './enums/user-role-code.enum.js';
import { UserStatus } from './enums/user-status.enum.js';
import { ACCESS_TOKEN_COOKIE, REFRESH_TOKEN_COOKIE } from './utils/cookie.util.js';

describe('AuthServiceController', () => {
  let authServiceController: AuthServiceController;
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

  beforeEach(async () => {
    vi.clearAllMocks();
    mockDatabaseService.healthCheck.mockResolvedValue({ connected: true });

    const app: TestingModule = await Test.createTestingModule({
      controllers: [AuthServiceController],
      providers: [
        AuthServiceService,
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

    authServiceController = app.get<AuthServiceController>(AuthServiceController);
  });

  describe('root', () => {
    it('should return "Hello World!"', () => {
      expect(authServiceController.getHello()).toBe('Hello World!');
    });
  });

  describe('health/db', () => {
    it('should report database health status', async () => {
      await expect(authServiceController.checkDatabaseHealth()).resolves.toEqual({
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

      const response = await authServiceController.signup(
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

      const result = authServiceController.logout(mockRes);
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
  });
});
