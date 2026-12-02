import { Global, Logger, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { Pool, type PoolConfig } from 'pg';
import { PG_POOL } from './database.constants.js';
import { DatabaseService } from './database.service.js';

@Global()
@Module({
  imports: [ConfigModule],
  providers: [
    {
      provide: PG_POOL,
      inject: [ConfigService],
      useFactory: (configService: ConfigService): Pool => {
        const logger = new Logger('DatabaseModule');
        const connectionString = configService.get<string>('DATABASE_URL');
        const useSsl = configService.get<string>('DB_SSL') === 'true';

        const poolConfig: PoolConfig = connectionString
          ? {
              connectionString,
              ssl: useSsl ? { rejectUnauthorized: false } : undefined,
            }
          : {
              host: configService.get<string>('DB_HOST') ?? 'localhost',
              port: Number(configService.get<string>('DB_PORT') ?? 5432),
              user: configService.get<string>('DB_USER') ?? 'postgres',
              password: configService.get<string>('DB_PASSWORD') ?? '',
              database: configService.get<string>('DB_NAME') ?? 'tripmate',
              ssl: useSsl ? { rejectUnauthorized: false } : undefined,
            };

        poolConfig.max = Number(configService.get<string>('DB_POOL_MAX') ?? 10);
        poolConfig.idleTimeoutMillis = 30_000;
        poolConfig.connectionTimeoutMillis = 5_000;

        const pool = new Pool(poolConfig);
        pool.on('error', (err) => {
          logger.error(`Unexpected PostgreSQL pool error: ${err.message}`);
        });

        return pool;
      },
    },
    DatabaseService,
  ],
  exports: [PG_POOL, DatabaseService],
})
export class DatabaseModule {}

