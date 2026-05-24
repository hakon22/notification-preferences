import { Container } from 'typescript-ioc';

import { DatabaseService } from '@/db/database.service';
import { LoggerService } from '@/services/app/logger.service';

export abstract class BaseService {
  protected readonly loggerService = Container.get(LoggerService);

  protected readonly databaseService = Container.get(DatabaseService);
}
