import express from 'express';
import { Container, Singleton } from 'typescript-ioc';

import { EvaluationRoute } from '@/routes/evaluation.route';
import { PreferencesRoute } from '@/routes/preferences.route';
import { UsersRoute } from '@/routes/users.route';

@Singleton
export class RouterService {
  private readonly preferencesRoute = Container.get(PreferencesRoute);

  private readonly evaluationRoute = Container.get(EvaluationRoute);

  private readonly usersRoute = Container.get(UsersRoute);

  private readonly router = express.Router();

  private readonly routesArray = [
    this.usersRoute,
    this.preferencesRoute,
    this.evaluationRoute,
  ];

  /**
   * Регистрирует все route-классы.
   * @returns void.
   */
  public set = (): void => {
    this.routesArray.forEach((route) => route.set(this.router));
  };

  /**
   * Возвращает инициализированный router.
   * @returns Экземпляр express router.
   */
  public get = (): express.Router => this.router;
}
