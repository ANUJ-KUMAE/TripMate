import { Injectable } from '@nestjs/common';
import { DatabaseService } from '@app/common';
import { UserRoleCode } from '../../enums/user-role-code.enum.js';
import {
  type RbacSidebarResponseDto,
  type SidebarMenuItemDto,
} from './dto/rbac.dto.js';

const VALID_ROLES = new Set<string>(Object.values(UserRoleCode));

@Injectable()
export class RbacService {
  constructor(private readonly databaseService: DatabaseService) {}

  /**
   * Resolve active RBAC roles and sidebar menu items for the authenticated user.
   */
  async getSidebarForRoles(
    rawRoles: string[] = [],
  ): Promise<RbacSidebarResponseDto> {
    const roles = this.normalizeRoleCodes(rawRoles);
    const items: SidebarMenuItemDto[] = [];

    if (roles.length > 0) {
      await this.databaseService.query(
        `SELECT code FROM auth_db.user_roles WHERE code = ANY($1::public.user_role_code[])`,
        [roles],
      );
    }

    return {
      roles,
      items,
    };
  }

  private normalizeRoleCodes(rawRoles: string[]): UserRoleCode[] {
    const unique = new Set<UserRoleCode>();
    for (const role of rawRoles) {
      if (VALID_ROLES.has(role)) {
        unique.add(role as UserRoleCode);
      }
    }
    return unique.size > 0 ? Array.from(unique) : [UserRoleCode.CUSTOMER];
  }
}

