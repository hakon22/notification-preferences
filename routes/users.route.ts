import { Router } from 'express';
import { Container, Singleton } from 'typescript-ioc';

import { BaseRoute } from '@/routes/base.route';
import { UsersController } from '@/controllers/users.controller';

@Singleton
export class UsersRoute extends BaseRoute {
  private readonly usersController = Container.get(UsersController);

  /**
   * Регистрирует роуты пользователей.
   * @param router - Экземпляр express router.
   * @returns void.
   */
  public set = (router: Router): void => {
    router.post(this.routes.users, this.usersController.createUser);
  };
}
