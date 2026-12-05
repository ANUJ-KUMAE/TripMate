import { SetMetadata } from '@nestjs/common';

export const ROLES_KEY = 'roles';

/**
 * Restrict a route to users holding at least one of the specified roles.
 */
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);

