import { UserRoleCode } from '../enums/user-role-code.enum.js';

/**
 * Entity representing `auth_db.user_roles`.
 */
export class UserRoleEntity {
  /** Primary key (integer identity) */
  id: number;

  /** Unique role code (`public.user_role_code`, not null, unique) */
  code: UserRoleCode;

  /** Human-readable role name (varchar(80), not null) */
  name: string;

  /** Record creation timestamp (timestamptz, not null) */
  createdAt: Date;
}
