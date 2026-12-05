import { Controller, Get, UseGuards } from '@nestjs/common';
import { CurrentUser, JwtAuthGuard, RolesGuard } from '@app/common';
import { type RbacSidebarResponseDto } from './dto/rbac.dto.js';
import { RbacService } from './rbac.service.js';

@Controller('rbac')
@UseGuards(JwtAuthGuard, RolesGuard)
export class RbacController {
  constructor(private readonly rbacService: RbacService) {}

  @Get('sidebar')
  getSidebar(
    @CurrentUser('roles') roles: string[] = [],
  ): Promise<RbacSidebarResponseDto> {
    return this.rbacService.getSidebarForRoles(roles);
  }
}

