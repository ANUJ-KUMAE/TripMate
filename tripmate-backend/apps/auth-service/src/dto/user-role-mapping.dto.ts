/**
 * Payload for assigning a role to a user in `auth_db.user_role_mappings`.
 */
export class CreateUserRoleMappingDto {
  userId: number;
  roleId: number;
}

/**
 * Response representation of `auth_db.user_role_mappings`.
 */
export class UserRoleMappingResponseDto {
  id: number;
  userId: number;
  roleId: number;
  createdAt: Date;
}

