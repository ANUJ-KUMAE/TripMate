import { UserRoleCode } from '../../../enums/user-role-code.enum.js';

/**
 * Payload for creating a role in `auth_db.user_roles`.
 */
export class CreateUserRoleDto {
  code: UserRoleCode;
  name: string;
}

/**
 * Payload for updating a role in `auth_db.user_roles`.
 */
export class UpdateUserRoleDto {
  name?: string;
}

/**
 * Response representation of `auth_db.user_roles`.
 */
export class UserRoleResponseDto {
  id: number;
  code: UserRoleCode;
  name: string;
  createdAt: Date;
}
