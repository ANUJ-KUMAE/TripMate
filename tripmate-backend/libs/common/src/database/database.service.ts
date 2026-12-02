import {
  Inject,
  Injectable,
  Logger,
  type OnModuleDestroy,
  type OnModuleInit,
} from '@nestjs/common';
import {
  type Pool,
  type PoolClient,
  type QueryResult,
  type QueryResultRow,
} from 'pg';
import { PG_POOL } from './database.constants.js';

@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(DatabaseService.name);

  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  async onModuleInit(): Promise<void> {
    const status = await this.healthCheck();
    if (status.connected) {
      this.logger.log('PostgreSQL connection established');
    } else {
      this.logger.warn(
        `PostgreSQL connection check failed at startup: ${status.error ?? 'Unknown error'}`,
      );
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.pool.end();
  }

  /** Execute a parameterized SQL query against the pool. */
  async query<T extends QueryResultRow = QueryResultRow>(
    text: string,
    params?: unknown[],
  ): Promise<QueryResult<T>> {
    return this.pool.query<T>(text, params);
  }

  /** Acquire a client from the pool for manual session control. */
  async getClient(): Promise<PoolClient> {
    return this.pool.connect();
  }

  /** Run work inside a database transaction with automatic commit/rollback. */
  async transaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const result = await fn(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  /** Verify PostgreSQL connectivity with a lightweight query. */
  async healthCheck(): Promise<{ connected: boolean; error?: string }> {
    try {
      await this.pool.query('SELECT 1');
      return { connected: true };
    } catch (error) {
      return {
        connected: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }
}

