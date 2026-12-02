import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { type DatabaseService } from '@app/common';
import { AuthServiceService } from './auth-service.service.js';
import { UserRoleCode } from './enums/user-role-code.enum.js';
import { UserStatus } from './enums/user-status.enum.js';
import { verifyJwt, signJwt } from './utils/jwt.util.js';
import { hashPassword } from './utils/password.util.js';

describe('AuthServiceService', () => {
  const mockDatabaseService = {
    healthCheck: vi.fn(),
    transaction: vi.fn(),
    query: vi.fn(),
  };

  const mockConfigService = {
    get: vi.fn((key: string) => {
      if (key === 'JWT_SECRET') return 'unit-test-access-secret';
      if (key === 'JWT_REFRESH_SECRET') return 'unit-test-refresh-secret';
      return undefined;
    }),
  };

  let service: AuthServiceService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new AuthServiceService(
      mockDatabaseService as unknown as DatabaseService,
      mockConfigService as unknown as ConfigService,
    );
  });

  it('creates a user via signup with fullName fallback and returns valid JWT tokens', async () => {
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
              phone: '+919876543210',
              password_hash: 'hashed',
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

    const result = await service.signup({
      fullName: 'Anuj Kumar',
      email: ' Anuj@Example.com ',
      phone: '+919876543210',
      password: 'password123',
    });

    expect(result.user.id).toBe(1);
    expect(result.user.firstName).toBe('Anuj');
    expect(result.user.lastName).toBe('Kumar');
    expect(result.user.email).toBe('anuj@example.com');
    expect(result.user.role).toBe(UserRoleCode.CUSTOMER);

    const decoded = verifyJwt(result.tokens.accessToken, 'unit-test-access-secret');
    expect(decoded?.sub).toBe(1);
    expect(decoded?.email).toBe('anuj@example.com');
    expect(decoded?.type).toBe('access');
  });

  it('throws ConflictException when email already exists', async () => {
    mockDatabaseService.transaction.mockRejectedValue({
      code: '23505',
      constraint: 'uq_users_email',
    });

    await expect(
      service.signup({
        firstName: 'Anuj',
        lastName: 'Kumar',
        email: 'anuj@example.com',
        password: 'password123',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('rejects self-signup with admin role', async () => {
    await expect(
      service.signup({
        firstName: 'Anuj',
        lastName: 'Kumar',
        email: 'anuj@example.com',
        password: 'password123',
        role: UserRoleCode.ADMIN,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('authenticates valid credentials on login', async () => {
    const now = new Date();
    const passwordHash = await hashPassword('password123');
    mockDatabaseService.query.mockResolvedValue({
      rows: [
        {
          id: 1,
          first_name: 'Anuj',
          last_name: 'Kumar',
          email: 'anuj@example.com',
          phone: null,
          password_hash: passwordHash,
          status: UserStatus.ACTIVE,
          email_verified_at: now,
          phone_verified_at: null,
          created_at: now,
          updated_at: now,
          roles: [UserRoleCode.Partner_HOTEL],
        },
      ],
    });

    const result = await service.login({
      email: 'ANUJ@example.com',
      password: 'password123',
      rememberMe: true,
    });

    expect(result.user.id).toBe(1);
    expect(result.user.role).toBe(UserRoleCode.Partner_HOTEL);
    expect(result.user.isEmailVerified).toBe(true);
    expect(
      verifyJwt(result.tokens.refreshToken, 'unit-test-refresh-secret')?.type,
    ).toBe('refresh');
  });

  it('throws UnauthorizedException for wrong password', async () => {
    const now = new Date();
    const passwordHash = await hashPassword('password123');
    mockDatabaseService.query.mockResolvedValue({
      rows: [
        {
          id: 1,
          first_name: 'Anuj',
          last_name: 'Kumar',
          email: 'anuj@example.com',
          phone: null,
          password_hash: passwordHash,
          status: UserStatus.ACTIVE,
          email_verified_at: null,
          phone_verified_at: null,
          created_at: now,
          updated_at: now,
          roles: [UserRoleCode.CUSTOMER],
        },
      ],
    });

    await expect(
      service.login({
        email: 'anuj@example.com',
        password: 'wrong-password',
      }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('throws ForbiddenException when account is suspended', async () => {
    const now = new Date();
    const passwordHash = await hashPassword('password123');
    mockDatabaseService.query.mockResolvedValue({
      rows: [
        {
          id: 1,
          first_name: 'Anuj',
          last_name: 'Kumar',
          email: 'anuj@example.com',
          phone: null,
          password_hash: passwordHash,
          status: UserStatus.SUSPENDED,
          email_verified_at: null,
          phone_verified_at: null,
          created_at: now,
          updated_at: now,
          roles: [UserRoleCode.CUSTOMER],
        },
      ],
    });

    await expect(
      service.login({
        email: 'anuj@example.com',
        password: 'password123',
      }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('returns selectable non-admin roles from getSelectableRoles', async () => {
    mockDatabaseService.query.mockResolvedValue({
      rows: [
        { id: 1, code: UserRoleCode.CUSTOMER, name: 'Customer' },
        { id: 2, code: UserRoleCode.Partner_HOTEL, name: 'Hotel Partner' },
      ],
    });

    const roles = await service.getSelectableRoles();
    expect(roles).toHaveLength(2);
    expect(roles[0].code).toBe(UserRoleCode.CUSTOMER);
  });

  it('updates verified status and role mapping via selectRole', async () => {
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
              password_hash: 'hash',
              status: UserStatus.ACTIVE,
              email_verified_at: now,
              phone_verified_at: null,
              created_at: now,
              updated_at: now,
            },
          ],
        })
        .mockResolvedValueOnce({ rows: [{ id: 3 }] })
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [] }),
    };

    mockDatabaseService.transaction.mockImplementation(
      async (fn: (client: typeof mockClient) => Promise<unknown>) => fn(mockClient),
    );

    const result = await service.selectRole({
      roleCode: UserRoleCode.Partner_HOTEL,
      email: 'anuj@example.com',
    });

    expect(result.user.role).toBe(UserRoleCode.Partner_HOTEL);
    expect(result.user.isEmailVerified).toBe(true);
    expect(result.tokens.accessToken).toBeTruthy();
  });

  it('resolves current user from HttpOnly access token cookie', async () => {
    const now = new Date();
    const token = signJwt(
      {
        sub: 1,
        email: 'anuj@example.com',
        roles: [UserRoleCode.CUSTOMER],
        type: 'access',
      },
      'unit-test-access-secret',
      900,
    );

    mockDatabaseService.query.mockResolvedValue({
      rows: [
        {
          id: 1,
          first_name: 'Anuj',
          last_name: 'Kumar',
          email: 'anuj@example.com',
          phone: null,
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

    const user = await service.getCurrentUser(
      undefined,
      `tripmate_access_token=${encodeURIComponent(token)}`,
    );
    expect(user.id).toBe(1);
    expect(user.email).toBe('anuj@example.com');
  });
});

