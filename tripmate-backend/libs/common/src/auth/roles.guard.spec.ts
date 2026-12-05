import { type ExecutionContext, ForbiddenException } from '@nestjs/common';
import { type Reflector } from '@nestjs/core';
import { describe, expect, it, vi } from 'vitest';
import { RolesGuard } from './roles.guard.js';

function createContext(roles?: string[]): ExecutionContext {
  const request = roles ? { user: { id: 1, email: 'a@b.com', roles } } : {};
  return {
    getHandler: () => ({}),
    getClass: () => ({}),
    switchToHttp: () => ({
      getRequest: () => request,
    }),
  } as unknown as ExecutionContext;
}

describe('RolesGuard', () => {
  it('allows access when no @Roles metadata is set', () => {
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue(undefined),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);

    expect(guard.canActivate(createContext(['customer']))).toBe(true);
  });

  it('allows access when user has one of the required roles', () => {
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue(['partner_hotel', 'admin']),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);

    expect(guard.canActivate(createContext(['partner_hotel']))).toBe(true);
  });

  it('throws ForbiddenException when user lacks required role', () => {
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue(['admin']),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);

    expect(() => guard.canActivate(createContext(['customer']))).toThrow(
      ForbiddenException,
    );
  });
});

