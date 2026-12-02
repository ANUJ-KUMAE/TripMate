/**
 * Entity representing `auth_db.user_role_mappings`.
 */
export class UserRoleMappingEntity {
  /** Primary key (integer identity) */
  id: number;

  /** Foreign key referencing `auth_db.users.id` (integer, not null) */
  userId: number;

  /** Foreign key referencing `auth_db.user_roles.id` (integer, not null) */
  roleId: number;

  /** Assignment creation timestamp (timestamptz, not null) */
  createdAt: Date;
}

