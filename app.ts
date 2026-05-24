import cors from 'cors';
import express from 'express';
import { Container, Singleton } from 'typescript-ioc';

import { BaseService } from '@/services/app/base.service';
import { RouterService } from '@/services/app/router.service';

@Singleton
export class ApplicationService extends BaseService {
  private readonly TAG = 'ApplicationService';

  private readonly routerService = Container.get(RouterService);

  /**
   * Создаёт и настраивает express приложение.
   * @returns Инициализированный express application.
   */
  public create = (): express.Express => {
    this.loggerService.info(this.TAG, 'Router setup started');
    this.routerService.set();
    this.loggerService.info(this.TAG, 'Router setup completed');

    this.loggerService.info(this.TAG, 'Express instance creating');
    const application = express();
    application.use(express.json());
    application.use(cors());
    application.use(this.routerService.get());
    this.loggerService.info(this.TAG, 'Express instance ready');
    return application;
  };

  /**
   * Инициализирует внешние зависимости приложения.
   * @returns Promise завершения инициализации.
   */
  public initInfrastructure = async (): Promise<void> => {
    this.loggerService.info(this.TAG, 'Infrastructure initialization started');
    await this.databaseService.init();
    this.loggerService.info(this.TAG, 'Infrastructure initialization completed');
  };
}
