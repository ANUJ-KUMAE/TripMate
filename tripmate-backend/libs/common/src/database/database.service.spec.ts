import { describe, it, expect, vi, beforeEach } from 'vitest';
import { type Pool } from 'pg';
import { DatabaseService } from './database.service.js';

describe('DatabaseService', () => {
  const mockClient = {
    query: vi.fn(),
    release: vi.fn(),
  };

  const mockPool = {
    query: vi.fn(),
    connect: vi.fn(),
    end: vi.fn(),
  };

  let service: DatabaseService;

  beforeEach(() => {
    vi.clearAllMocks();
    mockPool.connect.mockResolvedValue(mockClient);
    service = new DatabaseService(mockPool as unknown as Pool);
  });

  it('executes parameterized queries on the pool', async () => {
    mockPool.query.mockResolvedValue({ rows: [{ id: '1' }], rowCount: 1 });
    const res = await service.query('SELECT * FROM auth_db.users WHERE id = $1', ['1']);
    expect(mockPool.query).toHaveBeenCalledWith(
      'SELECT * FROM auth_db.users WHERE id = $1',
      ['1'],
    );
    expect(res.rows).toEqual([{ id: '1' }]);
  });

  it('commits transaction on success and releases client', async () => {
    mockClient.query.mockResolvedValue({});
    const out = await service.transaction(async (client) => {
      await client.query('INSERT INTO auth_db.user_roles (code, name) VALUES ($1, $2)', [
        'guest',
        'Guest',
      ]);
      return 'done';
    });

    expect(out).toBe('done');
    expect(mockClient.query).toHaveBeenNthCalledWith(1, 'BEGIN');
    expect(mockClient.query).toHaveBeenNthCalledWith(3, 'COMMIT');
    expect(mockClient.release).toHaveBeenCalledTimes(1);
  });

  it('rolls back transaction on error and releases client', async () => {
    mockClient.query.mockResolvedValue({});
    await expect(
      service.transaction(async () => {
        throw new Error('insert failed');
      }),
    ).rejects.toThrow('insert failed');

    expect(mockClient.query).toHaveBeenNthCalledWith(1, 'BEGIN');
    expect(mockClient.query).toHaveBeenNthCalledWith(2, 'ROLLBACK');
    expect(mockClient.release).toHaveBeenCalledTimes(1);
  });

  it('returns connected true when healthCheck succeeds', async () => {
    mockPool.query.mockResolvedValue({ rows: [{ '?column?': 1 }] });
    await expect(service.healthCheck()).resolves.toEqual({ connected: true });
  });

  it('returns connected false with error message when healthCheck fails', async () => {
    mockPool.query.mockRejectedValue(new Error('connection refused'));
    await expect(service.healthCheck()).resolves.toEqual({
      connected: false,
      error: 'connection refused',
    });
  });

  it('closes pool on module destroy', async () => {
    mockPool.end.mockResolvedValue(undefined);
    await service.onModuleDestroy();
    expect(mockPool.end).toHaveBeenCalledTimes(1);
  });
});

