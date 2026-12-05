import { UserRoleCode } from '../../../enums/user-role-code.enum.js';
import { UserStatus } from '../../../enums/user-status.enum.js';

/**
 * Request body for `POST /auth/signup` (and `/auth/register`).
 * Accepts either `firstName` + `lastName` or `fullName`.
 */
export class SignupDto {
  firstName?: string;
  lastName?: string;
  fullName?: string;
  email: string;
  phone?: string | null;
  password: string;
  role?: UserRoleCode;
}

/**
 * Request body for `POST /auth/login`.
 */
export class LoginDto {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export class SelectRoleDto {
  roleCode: UserRoleCode;
  email?: string;
}

export class SelectableRoleDto {
  id: number;
  code: UserRoleCode;
  name: string;
}

export class UpdateAuthProfileDto {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string | null;
  dateOfBirth?: string | null;
  gender?: string | null;
}

export class RefreshTokenDto {
  refreshToken?: string;
}

export class VerifyEmailDto {
  code: string;
  email?: string;
}

export class VerifyPhoneDto {
  phone: string;
  code: string;
}

export class ChangePasswordDto {
  currentPassword: string;
  newPassword: string;
}

export class AuthTokensDto {
  accessToken: string;
  refreshToken: string;
}

export class AuthUserDto {
  id: number;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  phone: string | null;
  dateOfBirth: string | null;
  gender: string | null;
  role: UserRoleCode;
  roles: UserRoleCode[];
  status: UserStatus;
  isEmailVerified: boolean;
  isPhoneVerified: boolean;
  emailVerifiedAt: Date | null;
  phoneVerifiedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export class AuthResponseDto {
  user: AuthUserDto;
  tokens: AuthTokensDto;
}

