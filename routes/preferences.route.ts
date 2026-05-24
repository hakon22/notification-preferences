import { Router } from 'express';
import { Container, Singleton } from 'typescript-ioc';

import { PreferencesController } from '@/controllers/preferences.controller';
import { BaseRoute } from '@/routes/base.route';

@Singleton
export class PreferencesRoute extends BaseRoute {
  private readonly preferencesController = Container.get(PreferencesController);

  /**
   * Регистрирует роуты пользовательских предпочтений.
   * @param router - Экземпляр express router.
   * @returns void.
   */
  public set = (router: Router): void => {
    router.get(`${this.routes.users}/:id/preferences`, this.preferencesController.getUserPreferences);
    router.post(`${this.routes.users}/:id/preferences`, this.preferencesController.updateUserPreferences);
  };
}
