import { UserStatus } from '../enums/user-status.enum.js';

/**
 * Entity representing `auth_db.users`.
 */
export class UserEntity {
  /** Primary key (integer identity) */
  id: number;

  /** First name (varchar(80), not null) */
  firstName: string;

  /** Last name (varchar(80), not null) */
  lastName: string;

  /** Unique email address (varchar(255), not null, unique) */
  email: string;

  /** Optional unique phone number (varchar(20), nullable, unique) */
  phone: string | null;

  /** Optional date of birth (date, nullable) */
  dateOfBirth: string | null;

  /** Optional gender (varchar(40), nullable) */
  gender: string | null;

  /** Hashed password (text, not null) */
  passwordHash: string;

  /** Account lifecycle status (`public.user_status`, not null) */
  status: UserStatus;

  /** Timestamp when email was verified (timestamptz, nullable) */
  emailVerifiedAt: Date | null;

  /** Timestamp when phone was verified (timestamptz, nullable) */
  phoneVerifiedAt: Date | null;

  /** Record creation timestamp (timestamptz, not null) */
  createdAt: Date;

  /** Record last-update timestamp (timestamptz, not null) */
  updatedAt: Date;
}

