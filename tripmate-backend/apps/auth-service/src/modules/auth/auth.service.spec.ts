import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { type DatabaseService } from '@app/common';
import { AuthService } from './auth.service.js';
import { UserRoleCode } from '../../enums/user-role-code.enum.js';
import { UserStatus } from '../../enums/user-status.enum.js';
import { verifyJwt, signJwt } from '../../utils/jwt.util.js';
import { hashPassword } from '../../utils/password.util.js';

describe('AuthService', () => {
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

  let service: AuthService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new AuthService(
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

  it('resolves current user by userId', async () => {
    const now = new Date();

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

    const user = await service.getCurrentUser(1);
    expect(user.id).toBe(1);
    expect(user.email).toBe('anuj@example.com');
  });

  it('verifies phone number and updates user', async () => {
    const now = new Date();

    mockDatabaseService.query
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({
        rows: [
          {
            id: 1,
            first_name: 'Anuj',
            last_name: 'Kumar',
            email: 'anuj@example.com',
            phone: '+919876543210',
            password_hash: 'hash',
            status: UserStatus.ACTIVE,
            email_verified_at: now,
            phone_verified_at: now,
            created_at: now,
            updated_at: now,
            roles: '{customer}',
          },
        ],
      });

    const user = await service.verifyPhone(1, {
      phone: '+919876543210',
      code: '123456',
    });

    expect(user.phone).toBe('+919876543210');
    expect(user.isPhoneVerified).toBe(true);
    expect(user.role).toBe(UserRoleCode.CUSTOMER);
  });

  it('updates personal profile including dateOfBirth and gender', async () => {
    const now = new Date();
    mockDatabaseService.query
      .mockResolvedValueOnce({
        rows: [
          {
            id: 1,
            first_name: 'Anuj',
            last_name: 'Kumar',
            email: 'anuj@example.com',
            phone: null,
            date_of_birth: null,
            gender: null,
            password_hash: 'hash',
            status: UserStatus.ACTIVE,
            email_verified_at: now,
            phone_verified_at: null,
            created_at: now,
            updated_at: now,
            roles: [UserRoleCode.CUSTOMER],
          },
        ],
      })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({
        rows: [
          {
            id: 1,
            first_name: 'Anuj',
            last_name: 'Kumar',
            email: 'anuj@example.com',
            phone: null,
            date_of_birth: '1999-05-14',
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

    const updated = await service.updateProfile(1, {
      dateOfBirth: '1999-05-14',
      gender: 'Male',
    });

    expect(updated.dateOfBirth).toBe('1999-05-14');
    expect(updated.gender).toBe('Male');
    expect(mockDatabaseService.query).toHaveBeenNthCalledWith(
      2,
      expect.stringContaining('date_of_birth = $5::date'),
      ['Anuj', 'Kumar', 'anuj@example.com', null, '1999-05-14', 'Male', false, false, 1],
    );
  });

  it('refreshes tokens from a valid refresh cookie', async () => {
    const now = new Date();
    const refreshToken = signJwt(
      { sub: 1, email: 'anuj@example.com', roles: [UserRoleCode.CUSTOMER], type: 'refresh' },
      'unit-test-refresh-secret',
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

    const refreshed = await service.refreshTokens(
      undefined,
      `tripmate_refresh_token=${refreshToken}`,
    );

    expect(refreshed.user.gender).toBe('Male');
    expect(refreshed.tokens.accessToken).toBeTruthy();
    expect(refreshed.tokens.refreshToken).toBeTruthy();
  });

  it('defaults access token TTL to 1 hour (3600s)', () => {
    expect(service.getTokenTtls(false).accessTtl).toBe(3600);
  });

  it('changes password when current password matches', async () => {
    const oldHash = await hashPassword('oldPass123');
    mockDatabaseService.query
      .mockResolvedValueOnce({ rows: [{ password_hash: oldHash }] })
      .mockResolvedValueOnce({ rows: [] });

    const res = await service.changePassword(1, {
      currentPassword: 'oldPass123',
      newPassword: 'newPass456',
    });

    expect(res).toEqual({ success: true });
  });
});

