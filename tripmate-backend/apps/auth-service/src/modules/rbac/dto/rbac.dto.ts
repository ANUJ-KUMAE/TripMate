import { type UserRoleCode } from '../../../enums/user-role-code.enum.js';

export class SidebarMenuItemDto {
  key: string;
  label: string;
  path: string;
  icon?: string;
  allowedRoles: UserRoleCode[];
}

export class RbacSidebarResponseDto {
  roles: UserRoleCode[];
  items: SidebarMenuItemDto[];
}

