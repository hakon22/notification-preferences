import 'dotenv/config';

import { Container, Singleton } from 'typescript-ioc';
import { DataSource, type DataSourceOptions, type EntityManager } from 'typeorm';

import { entities } from '@/db/entities/index';
import { resolveDatabaseSchema } from '@/db/helpers/resolve-database-schema.helper';
import { resolveDatabaseUrl } from '@/db/helpers/resolve-database-url.helper';
import { LoggerService } from '@/services/app/logger.service';

const resolveDatabaseHost = (host: string): string => {
  try {
    return new URL(resolveDatabaseUrl(`postgres://${host}`)).hostname;
  } catch {
    return host;
  }
};

const getDataSourceOptions = (): DataSourceOptions => {
  const {
    DB_HOST = 'localhost',
    DB_PORT = '5432',
    DB_USERNAME = 'postgres',
    DB_PASSWORD = 'postgres',
    DB_DATABASE = 'notification_preferences',
    DB_SCHEMA = resolveDatabaseSchema(),
    DB_LOGGING = 'false',
    DB_TYPE = 'postgres',
    NODE_ENV = 'development',
  } = process.env;

  if (DB_TYPE === 'sqljs') {
    return {
      type: 'sqljs',
      synchronize: true,
      logging: false,
      entities,
    };
  }

  return {
    type: 'postgres',
    host: resolveDatabaseHost(DB_HOST),
    port: Number(DB_PORT),
    username: DB_USERNAME,
    password: DB_PASSWORD,
    database: DB_DATABASE,
    schema: DB_SCHEMA,
    synchronize: false,
    logging: DB_LOGGING === 'true',
    entities,
    migrations: [`db/migrations/*.${NODE_ENV === 'production' ? 'js' : 'ts'}`],
  };
};

export const databaseConfig = new DataSource(getDataSourceOptions());

@Singleton
export abstract class DatabaseService {
  private readonly TAG = 'DatabaseService';

  private readonly db: DataSource;

  private readonly loggerService = Container.get(LoggerService);

  constructor() {
    this.db = new DataSource(getDataSourceOptions());
  }

  /**
   * Инициализирует подключение к БД.
   * @returns Promise с результатом инициализации.
   */
  public init = async (): Promise<void> => {
    if (this.db.isInitialized) {
      this.loggerService.info(this.TAG, 'Database connection already initialized');
      return;
    }

    this.loggerService.info(this.TAG, 'Database connection initializing', {
      type: this.db.options.type,
      host: this.db.options.type === 'postgres' ? this.db.options.host : undefined,
      port: this.db.options.type === 'postgres' ? this.db.options.port : undefined,
      database: this.db.options.type === 'postgres' ? this.db.options.database : undefined,
      schema: this.db.options.type === 'postgres' ? this.db.options.schema : undefined,
    });

    await this.db.initialize();
    this.loggerService.info(this.TAG, 'Database connection initialized', {
      type: this.db.options.type,
    });
  };

  /**
   * Возвращает объект DataSource после инициализации.
   * @returns Инициализированный DataSource.
   */
  public getDataSource = (): DataSource => {
    if (!this.db.isInitialized) {
      throw new Error('Database connection is not initialized. Please call init() first.');
    }

    return this.db;
  };

  /**
   * Возвращает manager БД после инициализации подключения.
   * @returns Инициализированный EntityManager.
   */
  public getManager = (): EntityManager => this.getDataSource().manager;

  /**
   * Закрывает текущее соединение с БД.
   * @returns Promise завершения закрытия.
   */
  public destroy = async (): Promise<void> => {
    if (!this.db.isInitialized) {
      this.loggerService.info(this.TAG, 'Database connection destroy skipped (not initialized)');
      return;
    }

    this.loggerService.info(this.TAG, 'Database connection destroying');
    await this.db.destroy();
    this.loggerService.info(this.TAG, 'Database connection destroyed');
  };
}
