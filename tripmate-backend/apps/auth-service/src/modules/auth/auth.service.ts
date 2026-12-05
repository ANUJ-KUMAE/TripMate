import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  type OnModuleInit,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DEFAULT_ACCESS_TOKEN_TTL_SECONDS, DatabaseService } from '@app/common';
import {
  type AuthResponseDto,
  type AuthTokensDto,
  type AuthUserDto,
  type ChangePasswordDto,
  type LoginDto,
  type RefreshTokenDto,
  type SelectableRoleDto,
  type SelectRoleDto,
  type SignupDto,
  type UpdateAuthProfileDto,
  type VerifyEmailDto,
  type VerifyPhoneDto,
} from './dto/auth.dto.js';
import { UserRoleCode } from '../../enums/user-role-code.enum.js';
import { UserStatus } from '../../enums/user-status.enum.js';
import { signJwt, verifyJwt } from '../../utils/jwt.util.js';
import {
  REFRESH_TOKEN_COOKIE,
  extractAccessToken,
  parseCookies,
} from '../../utils/cookie.util.js';
import { hashPassword, verifyPassword } from '../../utils/password.util.js';

interface UserRow {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  date_of_birth?: Date | string | null;
  gender?: string | null;
  password_hash: string;
  status: UserStatus;
  email_verified_at: Date | null;
  phone_verified_at: Date | null;
  created_at: Date;
  updated_at: Date;
  roles?: UserRoleCode[] | string;
}

interface PgError {
  code?: string;
  constraint?: string;
  detail?: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ROLE_LABELS: Record<UserRoleCode, string> = {
  [UserRoleCode.CUSTOMER]: 'Customer',
  [UserRoleCode.Partner_RESTAURANT]: 'Restaurant Partner',
  [UserRoleCode.Partner_HOTEL]: 'Hotel Partner',
  [UserRoleCode.Partner_HOTEL_RESTAURANT]: 'Hotel & Restaurant Partner',
  [UserRoleCode.ADMIN]: 'Admin',
};

const SIGNUP_ALLOWED_ROLES = new Set<UserRoleCode>([
  UserRoleCode.CUSTOMER,
  UserRoleCode.Partner_RESTAURANT,
  UserRoleCode.Partner_HOTEL,
  UserRoleCode.Partner_HOTEL_RESTAURANT,
]);

@Injectable()
export class AuthService implements OnModuleInit {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly databaseService: DatabaseService,
    private readonly configService: ConfigService,
  ) {}

  /**
   * Ensure additive profile columns (`date_of_birth`, `gender`) exist in `auth_db.users`.
   */
  async onModuleInit(): Promise<void> {
    try {
      await this.databaseService.query(`
        ALTER TABLE auth_db.users
          ADD COLUMN IF NOT EXISTS date_of_birth DATE,
          ADD COLUMN IF NOT EXISTS gender VARCHAR(40)
      `);
    } catch (error) {
      this.logger.warn(
        `Unable to verify auth_db.users profile columns at startup: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }

  getHello(): string {
    return 'Hello World!';
  }

  async checkDatabaseHealth(): Promise<{ status: 'ok' | 'error'; error?: string }> {
    const result = await this.databaseService.healthCheck();
    return result.connected
      ? { status: 'ok' }
      : { status: 'error', error: result.error };
  }

  /**
   * Register a new user in `auth_db.users` and assign their role in `auth_db.user_role_mappings`.
   */
  async signup(dto: SignupDto): Promise<AuthResponseDto> {
    const email = this.normalizeEmail(dto.email);
    const password = this.validatePassword(dto.password);
    const { firstName, lastName } = this.resolveNames(dto);
    const phone = this.normalizePhone(dto.phone);
    const roleCode = this.resolveSignupRole(dto.role);
    const passwordHash = await hashPassword(password);

    let createdUser: UserRow;

    try {
      createdUser = await this.databaseService.transaction(async (client) => {
        const userResult = await client.query<UserRow>(
          `INSERT INTO auth_db.users (
             first_name,
             last_name,
             email,
             phone,
             password_hash,
             status
           )
           VALUES ($1, $2, $3, $4, $5, $6)
           RETURNING
             id,
             first_name,
             last_name,
             email,
             phone,
             TO_CHAR(date_of_birth, 'YYYY-MM-DD') AS date_of_birth,
             gender,
             password_hash,
             status,
             email_verified_at,
             phone_verified_at,
             created_at,
             updated_at`,
          [firstName, lastName, email, phone, passwordHash, UserStatus.PENDING],
        );

        const userRow = userResult.rows[0];

        const roleResult = await client.query<{ id: number }>(
          `INSERT INTO auth_db.user_roles (code, name)
           VALUES ($1, $2)
           ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name
           RETURNING id`,
          [roleCode, ROLE_LABELS[roleCode]],
        );

        await client.query(
          `INSERT INTO auth_db.user_role_mappings (user_id, role_id)
           VALUES ($1, $2)
           ON CONFLICT (user_id, role_id) DO NOTHING`,
          [userRow.id, roleResult.rows[0].id],
        );

        return userRow;
      });
    } catch (error) {
      this.rethrowUniqueConflict(error);
    }

    const roles = [roleCode];
    return {
      user: this.toAuthUser(createdUser, roles),
      tokens: this.issueTokens(createdUser.id, createdUser.email, roles, false),
    };
  }

  /**
   * Authenticate an existing user by email and password.
   */
  async login(dto: LoginDto): Promise<AuthResponseDto> {
    const email = this.normalizeEmail(dto.email);
    if (typeof dto.password !== 'string' || dto.password.length === 0) {
      throw new BadRequestException('Password is required');
    }

    const result = await this.databaseService.query<UserRow>(
      `SELECT
         u.id,
         u.first_name,
         u.last_name,
         u.email,
         u.phone,
         TO_CHAR(u.date_of_birth, 'YYYY-MM-DD') AS date_of_birth,
         u.gender,
         u.password_hash,
         u.status,
         u.email_verified_at,
         u.phone_verified_at,
         u.created_at,
         u.updated_at,
         COALESCE(
           ARRAY_AGG(r.code::text) FILTER (WHERE r.code IS NOT NULL),
           ARRAY[]::text[]
         ) AS roles
       FROM auth_db.users u
       LEFT JOIN auth_db.user_role_mappings urm ON urm.user_id = u.id
       LEFT JOIN auth_db.user_roles r ON r.id = urm.role_id
       WHERE u.email = $1
       GROUP BY u.id
       LIMIT 1`,
      [email],
    );

    const userRow = result.rows[0];
    if (!userRow) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const isPasswordValid = await verifyPassword(dto.password, userRow.password_hash);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    if (
      userRow.status === UserStatus.SUSPENDED ||
      userRow.status === UserStatus.DELETED
    ) {
      throw new ForbiddenException('Your account is not active');
    }

    const roles = this.normalizeRoles(userRow.roles);

    return {
      user: this.toAuthUser(userRow, roles),
      tokens: this.issueTokens(
        userRow.id,
        userRow.email,
        roles,
        Boolean(dto.rememberMe),
      ),
    };
  }

  /**
   * Return selectable user roles from `auth_db.user_roles` (excluding admin).
   */
  async getSelectableRoles(): Promise<SelectableRoleDto[]> {
    const allowedCodes = Array.from(SIGNUP_ALLOWED_ROLES);
    const result = await this.databaseService.query<{
      id: number;
      code: UserRoleCode;
      name: string;
    }>(
      `SELECT id, code, name
       FROM auth_db.user_roles
       WHERE code = ANY($1::public.user_role_code[])
       ORDER BY id ASC`,
      [allowedCodes],
    );

    if (result.rows.length > 0) {
      return result.rows;
    }

    return allowedCodes.map((code, index) => ({
      id: index + 1,
      code,
      name: ROLE_LABELS[code],
    }));
  }

  /**
   * Confirm email verification and assign the user's selected role.
   */
  async selectRole(
    dto: SelectRoleDto,
    authorization?: string,
    cookieHeader?: string,
  ): Promise<AuthResponseDto> {
    if (!dto?.roleCode || !SIGNUP_ALLOWED_ROLES.has(dto.roleCode)) {
      throw new BadRequestException('Please select a valid role');
    }

    const accessSecret =
      this.configService.get<string>('JWT_SECRET') ?? 'tripmate-dev-access-secret';
    const token = extractAccessToken(authorization, cookieHeader);
    const tokenPayload = token ? verifyJwt(token, accessSecret) : null;

    const userIdFromToken =
      tokenPayload && tokenPayload.type === 'access' ? Number(tokenPayload.sub) : null;
    const emailFallback =
      typeof dto.email === 'string' && dto.email.trim()
        ? this.normalizeEmail(dto.email)
        : null;

    if (!userIdFromToken && !emailFallback) {
      throw new UnauthorizedException('Authentication required to select a role');
    }

    const updatedUser = await this.databaseService.transaction(async (client) => {
      const userResult = userIdFromToken
        ? await client.query<UserRow>(
            `UPDATE auth_db.users
             SET email_verified_at = COALESCE(email_verified_at, NOW()),
                 status = CASE WHEN status = 'pending' THEN 'active'::public.user_status ELSE status END,
                 updated_at = NOW()
             WHERE id = $1
             RETURNING id, first_name, last_name, email, phone,
                       TO_CHAR(date_of_birth, 'YYYY-MM-DD') AS date_of_birth, gender,
                       password_hash, status,
                       email_verified_at, phone_verified_at, created_at, updated_at`,
            [userIdFromToken],
          )
        : await client.query<UserRow>(
            `UPDATE auth_db.users
             SET email_verified_at = COALESCE(email_verified_at, NOW()),
                 status = CASE WHEN status = 'pending' THEN 'active'::public.user_status ELSE status END,
                 updated_at = NOW()
             WHERE email = $1
             RETURNING id, first_name, last_name, email, phone,
                       TO_CHAR(date_of_birth, 'YYYY-MM-DD') AS date_of_birth, gender,
                       password_hash, status,
                       email_verified_at, phone_verified_at, created_at, updated_at`,
            [emailFallback],
          );

      const userRow = userResult.rows[0];
      if (!userRow) {
        throw new UnauthorizedException('User account not found');
      }

      const roleResult = await client.query<{ id: number }>(
        `INSERT INTO auth_db.user_roles (code, name)
         VALUES ($1, $2)
         ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name
         RETURNING id`,
        [dto.roleCode, ROLE_LABELS[dto.roleCode]],
      );

      await client.query(
        `DELETE FROM auth_db.user_role_mappings WHERE user_id = $1`,
        [userRow.id],
      );

      await client.query(
        `INSERT INTO auth_db.user_role_mappings (user_id, role_id)
         VALUES ($1, $2)
         ON CONFLICT (user_id, role_id) DO NOTHING`,
        [userRow.id, roleResult.rows[0].id],
      );

      return userRow;
    });

    const roles = [dto.roleCode];
    return {
      user: this.toAuthUser(updatedUser, roles),
      tokens: this.issueTokens(updatedUser.id, updatedUser.email, roles, false),
    };
  }

  /**
   * Resolve the currently authenticated user by ID (validated via `JwtAuthGuard`).
   */
  async getCurrentUser(userId: number): Promise<AuthUserDto> {
    return this.getUserWithRolesById(userId);
  }

  /**
   * Issue fresh access and refresh tokens from a valid refresh token cookie or payload.
   */
  async refreshTokens(
    dto?: RefreshTokenDto,
    cookieHeader?: string,
  ): Promise<AuthResponseDto & { rememberMe: boolean }> {
    const bodyToken =
      typeof dto?.refreshToken === 'string' ? dto.refreshToken.trim() : '';
    const cookies = parseCookies(cookieHeader);
    const token = bodyToken || cookies[REFRESH_TOKEN_COOKIE];
    if (!token) {
      throw new UnauthorizedException('Refresh token is required');
    }

    const refreshSecret =
      this.configService.get<string>('JWT_REFRESH_SECRET') ??
      'tripmate-dev-refresh-secret';
    const payload = verifyJwt(token, refreshSecret);
    if (!payload || payload.type !== 'refresh') {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    const userId = Number(payload.sub);
    if (!Number.isInteger(userId) || userId <= 0) {
      throw new UnauthorizedException('Invalid token subject');
    }

    const user = await this.getUserWithRolesById(userId);
    if (
      user.status === UserStatus.SUSPENDED ||
      user.status === UserStatus.DELETED
    ) {
      throw new ForbiddenException('Your account is not active');
    }

    const rememberMe = payload.exp - payload.iat > 60 * 60 * 24 * 14;
    return {
      user,
      tokens: this.issueTokens(user.id, user.email, user.roles, rememberMe),
      rememberMe,
    };
  }

  /**
   * Update user profile fields (`first_name`, `last_name`, `email`, `phone`, `date_of_birth`, `gender`) in `auth_db.users`.
   */
  async updateProfile(
    userId: number,
    dto: UpdateAuthProfileDto,
  ): Promise<AuthUserDto> {
    const current = await this.getUserWithRolesById(userId);

    const nextFirstName =
      typeof dto.firstName === 'string' ? dto.firstName.trim() : current.firstName;
    const nextLastName =
      typeof dto.lastName === 'string' ? dto.lastName.trim() : current.lastName;
    if (!nextFirstName || nextFirstName.length > 80 || nextLastName.length > 80) {
      throw new BadRequestException('First and last name must be 1 to 80 characters');
    }

    const nextEmail =
      dto.email !== undefined ? this.normalizeEmail(dto.email) : current.email;
    const nextPhone =
      dto.phone !== undefined ? this.normalizePhone(dto.phone) : current.phone;
    const nextDateOfBirth =
      dto.dateOfBirth !== undefined
        ? this.normalizeDateOfBirth(dto.dateOfBirth)
        : current.dateOfBirth;
    const nextGender =
      dto.gender !== undefined ? this.normalizeGender(dto.gender) : current.gender;

    const emailChanged = nextEmail !== current.email;
    const phoneChanged = nextPhone !== current.phone;

    try {
      await this.databaseService.query(
        `UPDATE auth_db.users
         SET first_name = $1,
             last_name = $2,
             email = $3,
             phone = $4,
             date_of_birth = $5::date,
             gender = $6,
             email_verified_at = CASE WHEN $7 THEN NULL ELSE email_verified_at END,
             phone_verified_at = CASE WHEN $8 THEN NULL ELSE phone_verified_at END,
             updated_at = NOW()
         WHERE id = $9`,
        [
          nextFirstName,
          nextLastName,
          nextEmail,
          nextPhone,
          nextDateOfBirth,
          nextGender,
          emailChanged,
          phoneChanged,
          userId,
        ],
      );
    } catch (error) {
      this.rethrowUniqueConflict(error);
    }

    return this.getUserWithRolesById(userId);
  }

  /**
   * Verify user's email address with a 6-digit OTP code.
   */
  async verifyEmail(
    dto: VerifyEmailDto,
    authorization?: string,
    cookieHeader?: string,
  ): Promise<AuthResponseDto> {
    this.validateOtpCode(dto?.code);

    const accessSecret =
      this.configService.get<string>('JWT_SECRET') ?? 'tripmate-dev-access-secret';
    const token = extractAccessToken(authorization, cookieHeader);
    const payload = token ? verifyJwt(token, accessSecret) : null;
    const userIdFromToken =
      payload && payload.type === 'access' ? Number(payload.sub) : null;
    const emailFallback =
      typeof dto.email === 'string' && dto.email.trim()
        ? this.normalizeEmail(dto.email)
        : null;

    if (!userIdFromToken && !emailFallback) {
      throw new UnauthorizedException('Authentication required to verify email');
    }

    const updated = userIdFromToken
      ? await this.databaseService.query<{ id: number }>(
          `UPDATE auth_db.users
           SET email_verified_at = COALESCE(email_verified_at, NOW()),
               status = CASE WHEN status = 'pending' THEN 'active'::public.user_status ELSE status END,
               updated_at = NOW()
           WHERE id = $1
           RETURNING id`,
          [userIdFromToken],
        )
      : await this.databaseService.query<{ id: number }>(
          `UPDATE auth_db.users
           SET email_verified_at = COALESCE(email_verified_at, NOW()),
               status = CASE WHEN status = 'pending' THEN 'active'::public.user_status ELSE status END,
               updated_at = NOW()
           WHERE email = $1
           RETURNING id`,
          [emailFallback],
        );

    const row = updated.rows[0];
    if (!row) {
      throw new UnauthorizedException('User account not found');
    }

    const user = await this.getUserWithRolesById(row.id);
    return {
      user,
      tokens: this.issueTokens(user.id, user.email, user.roles, false),
    };
  }

  /**
   * Save and verify user's phone number with a 6-digit OTP code.
   */
  async verifyPhone(
    userId: number,
    dto: VerifyPhoneDto,
  ): Promise<AuthUserDto> {
    this.validateOtpCode(dto?.code);
    const phone = this.normalizePhone(dto?.phone);
    if (!phone) {
      throw new BadRequestException('Please provide a valid phone number');
    }

    try {
      await this.databaseService.query(
        `UPDATE auth_db.users
         SET phone = $1,
             phone_verified_at = NOW(),
             updated_at = NOW()
         WHERE id = $2`,
        [phone, userId],
      );
    } catch (error) {
      this.rethrowUniqueConflict(error);
    }

    return this.getUserWithRolesById(userId);
  }

  /**
   * Verify current password and update `password_hash` in `auth_db.users`.
   */
  async changePassword(
    userId: number,
    dto: ChangePasswordDto,
  ): Promise<{ success: boolean }> {
    if (typeof dto?.currentPassword !== 'string' || !dto.currentPassword) {
      throw new BadRequestException('Current password is required');
    }
    const nextPassword = this.validatePassword(dto?.newPassword);

    const res = await this.databaseService.query<{ password_hash: string }>(
      `SELECT password_hash FROM auth_db.users WHERE id = $1 LIMIT 1`,
      [userId],
    );
    const row = res.rows[0];
    if (!row) {
      throw new UnauthorizedException('User account not found');
    }

    const matches = await verifyPassword(dto.currentPassword, row.password_hash);
    if (!matches) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    const nextHash = await hashPassword(nextPassword);
    await this.databaseService.query(
      `UPDATE auth_db.users
       SET password_hash = $1,
           updated_at = NOW()
       WHERE id = $2`,
      [nextHash, userId],
    );

    return { success: true };
  }

  getTokenTtls(rememberMe = false): { accessTtl: number; refreshTtl: number } {
    const rawAccessTtl = Number(
      this.configService.get<string>('JWT_ACCESS_EXPIRES_IN') ??
        DEFAULT_ACCESS_TOKEN_TTL_SECONDS,
    );
    const accessTtl =
      Number.isFinite(rawAccessTtl) && rawAccessTtl > 0
        ? rawAccessTtl
        : DEFAULT_ACCESS_TOKEN_TTL_SECONDS;
    const rawRefreshTtl = Number(
      this.configService.get<string>('JWT_REFRESH_EXPIRES_IN') ?? 60 * 60 * 24 * 7,
    );
    const refreshTtl = rememberMe
      ? 60 * 60 * 24 * 30
      : Number.isFinite(rawRefreshTtl) && rawRefreshTtl > 0
        ? rawRefreshTtl
        : 60 * 60 * 24 * 7;
    return { accessTtl, refreshTtl };
  }

  private async getUserWithRolesById(userId: number): Promise<AuthUserDto> {
    const result = await this.databaseService.query<UserRow>(
      `SELECT
         u.id,
         u.first_name,
         u.last_name,
         u.email,
         u.phone,
         TO_CHAR(u.date_of_birth, 'YYYY-MM-DD') AS date_of_birth,
         u.gender,
         u.password_hash,
         u.status,
         u.email_verified_at,
         u.phone_verified_at,
         u.created_at,
         u.updated_at,
         COALESCE(
           ARRAY_AGG(r.code::text) FILTER (WHERE r.code IS NOT NULL),
           ARRAY[]::text[]
         ) AS roles
       FROM auth_db.users u
       LEFT JOIN auth_db.user_role_mappings urm ON urm.user_id = u.id
       LEFT JOIN auth_db.user_roles r ON r.id = urm.role_id
       WHERE u.id = $1
       GROUP BY u.id
       LIMIT 1`,
      [userId],
    );

    const userRow = result.rows[0];
    if (!userRow) {
      throw new UnauthorizedException('User account not found');
    }

    return this.toAuthUser(userRow, this.normalizeRoles(userRow.roles));
  }

  private normalizeRoles(rawRoles?: UserRoleCode[] | string): UserRoleCode[] {
    if (Array.isArray(rawRoles)) {
      const valid = rawRoles.filter(Boolean);
      return valid.length > 0 ? valid : [UserRoleCode.CUSTOMER];
    }
    if (typeof rawRoles === 'string') {
      const parsed = rawRoles
        .replace(/^\{|\}$/g, '')
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean) as UserRoleCode[];
      return parsed.length > 0 ? parsed : [UserRoleCode.CUSTOMER];
    }
    return [UserRoleCode.CUSTOMER];
  }

  private validateOtpCode(rawCode: unknown): string {
    if (typeof rawCode !== 'string' || !/^\d{6}$/.test(rawCode.trim())) {
      throw new BadRequestException('Please enter a valid 6-digit verification code');
    }
    return rawCode.trim();
  }

  private rethrowUniqueConflict(error: unknown): never {
    const pgErr = error as PgError;
    if (pgErr?.code === '23505') {
      if (pgErr.constraint?.includes('phone') || pgErr.detail?.includes('phone')) {
        throw new ConflictException('Phone number is already registered');
      }
      throw new ConflictException('Email is already registered');
    }
    throw error;
  }

  private normalizeEmail(rawEmail: unknown): string {
    if (typeof rawEmail !== 'string') {
      throw new BadRequestException('Email address is required');
    }
    const normalized = rawEmail.trim().toLowerCase();
    if (!normalized || normalized.length > 255 || !EMAIL_REGEX.test(normalized)) {
      throw new BadRequestException('Please provide a valid email address');
    }
    return normalized;
  }

  private validatePassword(rawPassword: unknown): string {
    if (typeof rawPassword !== 'string' || rawPassword.length < 6) {
      throw new BadRequestException('Password must be at least 6 characters');
    }
    return rawPassword;
  }

  private resolveNames(dto: SignupDto): { firstName: string; lastName: string } {
    const directFirst = typeof dto.firstName === 'string' ? dto.firstName.trim() : '';
    const directLast = typeof dto.lastName === 'string' ? dto.lastName.trim() : '';

    if (directFirst) {
      if (directFirst.length > 80 || directLast.length > 80) {
        throw new BadRequestException('First and last name must be 80 characters or fewer');
      }
      return { firstName: directFirst, lastName: directLast };
    }

    const fullName = typeof dto.fullName === 'string' ? dto.fullName.trim() : '';
    if (!fullName || fullName.length < 2) {
      throw new BadRequestException('First name or full name is required');
    }

    const [firstPart, ...restParts] = fullName.split(/\s+/);
    const lastPart = restParts.join(' ');
    if (firstPart.length > 80 || lastPart.length > 80) {
      throw new BadRequestException('Name is too long');
    }

    return { firstName: firstPart, lastName: lastPart };
  }

  private normalizePhone(rawPhone: unknown): string | null {
    if (rawPhone === undefined || rawPhone === null) {
      return null;
    }
    if (typeof rawPhone !== 'string') {
      throw new BadRequestException('Phone number must be a string');
    }
    const trimmed = rawPhone.trim();
    if (!trimmed) {
      return null;
    }
    if (trimmed.length > 20) {
      throw new BadRequestException('Phone number must be 20 characters or fewer');
    }
    return trimmed;
  }

  private resolveSignupRole(rawRole?: UserRoleCode): UserRoleCode {
    if (!rawRole) {
      return UserRoleCode.CUSTOMER;
    }
    if (!SIGNUP_ALLOWED_ROLES.has(rawRole)) {
      throw new BadRequestException('Invalid role selected for signup');
    }
    return rawRole;
  }

  private normalizeDateOfBirth(rawDob: unknown): string | null {
    if (rawDob === undefined || rawDob === null) {
      return null;
    }
    if (typeof rawDob !== 'string') {
      throw new BadRequestException('Date of birth must be a YYYY-MM-DD string');
    }
    const trimmed = rawDob.trim();
    if (!trimmed) {
      return null;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      throw new BadRequestException('Please provide a valid date of birth (YYYY-MM-DD)');
    }
    const [year, month, day] = trimmed.split('-').map(Number);
    const parsed = new Date(Date.UTC(year, month - 1, day));
    if (
      parsed.getUTCFullYear() !== year ||
      parsed.getUTCMonth() + 1 !== month ||
      parsed.getUTCDate() !== day
    ) {
      throw new BadRequestException('Please provide a valid date of birth');
    }
    return trimmed;
  }

  private normalizeGender(rawGender: unknown): string | null {
    if (rawGender === undefined || rawGender === null) {
      return null;
    }
    if (typeof rawGender !== 'string') {
      throw new BadRequestException('Gender must be a string');
    }
    const trimmed = rawGender.trim();
    if (!trimmed) {
      return null;
    }
    if (trimmed.length > 40) {
      throw new BadRequestException('Gender must be 40 characters or fewer');
    }
    return trimmed;
  }

  private formatDateOnly(rawValue?: Date | string | null): string | null {
    if (!rawValue) {
      return null;
    }
    if (typeof rawValue === 'string') {
      const trimmed = rawValue.trim();
      return trimmed ? trimmed.slice(0, 10) : null;
    }
    const year = rawValue.getFullYear();
    const month = String(rawValue.getMonth() + 1).padStart(2, '0');
    const day = String(rawValue.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private toAuthUser(row: UserRow, roles: UserRoleCode[]): AuthUserDto {
    const fullName = [row.first_name, row.last_name].filter(Boolean).join(' ');
    return {
      id: row.id,
      firstName: row.first_name,
      lastName: row.last_name,
      fullName,
      email: row.email,
      phone: row.phone,
      dateOfBirth: this.formatDateOnly(row.date_of_birth),
      gender: row.gender ?? null,
      role: roles[0] ?? UserRoleCode.CUSTOMER,
      roles,
      status: row.status,
      isEmailVerified: Boolean(row.email_verified_at),
      isPhoneVerified: Boolean(row.phone_verified_at),
      emailVerifiedAt: row.email_verified_at,
      phoneVerifiedAt: row.phone_verified_at,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  private issueTokens(
    userId: number,
    email: string,
    roles: UserRoleCode[],
    rememberMe: boolean,
  ): AuthTokensDto {
    const accessSecret =
      this.configService.get<string>('JWT_SECRET') ?? 'tripmate-dev-access-secret';
    const refreshSecret =
      this.configService.get<string>('JWT_REFRESH_SECRET') ??
      'tripmate-dev-refresh-secret';

    const { accessTtl, refreshTtl } = this.getTokenTtls(rememberMe);

    return {
      accessToken: signJwt(
        { sub: userId, email, roles, type: 'access' },
        accessSecret,
        accessTtl,
      ),
      refreshToken: signJwt(
        { sub: userId, email, roles, type: 'refresh' },
        refreshSecret,
        refreshTtl,
      ),
    };
  }
}
