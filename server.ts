import 'dotenv/config';
import 'reflect-metadata';

import { Container } from 'typescript-ioc';
import type { Server as HttpServer } from 'http';

import { ApplicationService } from '@/app';
import { BaseService } from '@/services/app/base.service';

const { APP_PORT = '3010' } = process.env;

class Server extends BaseService {
  private readonly TAG = 'Server';

  private readonly applicationService = Container.get(ApplicationService);

  /**
   * Инициализирует инфраструктурные компоненты сервера.
   * @returns Promise завершения инициализации.
   */
  private init = async (): Promise<void> => {
    this.loggerService.info(this.TAG, 'Server initialization started');
    await this.applicationService.initInfrastructure();
    this.loggerService.info(this.TAG, 'Server initialization completed');
  };

  /**
   * Запускает HTTP сервер.
   * @returns Promise завершения старта.
   */
  public start = async (): Promise<void> => {
    try {
      await this.init();

      this.loggerService.info(this.TAG, 'Express bootstrap started');
      const application = this.applicationService.create();
      const httpServer: HttpServer = application.listen(Number(APP_PORT), () => {
        this.loggerService.info(this.TAG, 'Server started', {
          port: Number(APP_PORT),
        });
      });

      httpServer.on('error', (error) => {
        this.loggerService.error(this.TAG, 'Server listen failed', error);
      });
    } catch (error) {
      this.loggerService.error(this.TAG, 'Server startup failed', error);
      process.exitCode = 1;
    }
  };
}

const server = new Server();

server.start();
