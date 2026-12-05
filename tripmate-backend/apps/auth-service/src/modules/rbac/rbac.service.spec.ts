import { beforeEach, describe, expect, it, vi } from 'vitest';
import { type DatabaseService } from '@app/common';
import { UserRoleCode } from '../../enums/user-role-code.enum.js';
import { RbacService } from './rbac.service.js';

describe('RbacService', () => {
  const mockDatabaseService = {
    query: vi.fn(),
  };

  let service: RbacService;

  beforeEach(() => {
    vi.clearAllMocks();
    mockDatabaseService.query.mockResolvedValue({ rows: [] });
    service = new RbacService(
      mockDatabaseService as unknown as DatabaseService,
    );
  });

  it('normalizes valid roles and defaults to customer when empty', async () => {
    const emptyResult = await service.getSidebarForRoles([]);
    expect(emptyResult.roles).toEqual([UserRoleCode.CUSTOMER]);
    expect(emptyResult.items).toEqual([]);

    const partnerResult = await service.getSidebarForRoles([
      UserRoleCode.Partner_HOTEL,
      'unknown_role',
    ]);
    expect(partnerResult.roles).toEqual([UserRoleCode.Partner_HOTEL]);
    expect(mockDatabaseService.query).toHaveBeenCalledWith(
      expect.stringContaining('auth_db.user_roles'),
      [[UserRoleCode.Partner_HOTEL]],
    );
  });
});

