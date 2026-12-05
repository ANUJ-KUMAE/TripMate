import { UserStatus } from '../../../enums/user-status.enum.js';

/**
 * Payload for creating a new record in `auth_db.users`.
 */
export class CreateUserDto {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string | null;
  password: string;
  status?: UserStatus;
}

/**
 * Payload for updating an existing record in `auth_db.users`.
 */
export class UpdateUserDto {
  firstName?: string;
  lastName?: string;
  phone?: string | null;
  dateOfBirth?: string | null;
  gender?: string | null;
  status?: UserStatus;
  emailVerifiedAt?: Date | null;
  phoneVerifiedAt?: Date | null;
}

/**
 * Public-safe representation of `auth_db.users` (excludes `passwordHash`).
 */
export class UserResponseDto {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  dateOfBirth: string | null;
  gender: string | null;
  status: UserStatus;
  emailVerifiedAt: Date | null;
  phoneVerifiedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

