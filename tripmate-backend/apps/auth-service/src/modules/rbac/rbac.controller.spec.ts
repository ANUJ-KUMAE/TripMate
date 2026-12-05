import { Test, type TestingModule } from '@nestjs/testing';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { DatabaseService } from '@app/common';
import { UserRoleCode } from '../../enums/user-role-code.enum.js';
import { RbacController } from './rbac.controller.js';
import { RbacService } from './rbac.service.js';

describe('RbacController', () => {
  let rbacController: RbacController;
  const mockDatabaseService = {
    query: vi.fn(),
  };

  beforeAll(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      controllers: [RbacController],
      providers: [
        RbacService,
        {
          provide: DatabaseService,
          useValue: mockDatabaseService,
        },
      ],
    }).compile();

    rbacController = moduleRef.get<RbacController>(RbacController);
  }, 30000);

  beforeEach(() => {
    vi.clearAllMocks();
    mockDatabaseService.query.mockResolvedValue({ rows: [] });
  });

  it('returns sidebar payload for authenticated user roles', async () => {
    const result = await rbacController.getSidebar([UserRoleCode.ADMIN]);
    expect(result).toEqual({
      roles: [UserRoleCode.ADMIN],
      items: [],
    });
  });
});

