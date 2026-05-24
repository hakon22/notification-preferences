import { Container, Singleton } from 'typescript-ioc';
import type { Request, Response } from 'express';

import { BaseController } from '@/controllers/base.controller';
import { UsersService } from '@/services/users/users.service';
import { createUserRequestSchema } from '@/types/preferences/schemas/create-user-request.schema';
import type { CreateUserRequestInterface } from '@/types/preferences/interfaces/create-user-request.interface';

@Singleton
export class UsersController extends BaseController {
  private readonly TAG = 'UsersController';

  private readonly usersService = Container.get(UsersService);

  /**
   * Обрабатывает создание пользователя.
   * @param request - HTTP запрос.
   * @param response - HTTP ответ.
   * @returns HTTP ответ с созданным пользователем.
   */
  public createUser = async (req: Request, res: Response): Promise<Response> => {
    try {
      const body = await createUserRequestSchema.validate(req.body, this.validateOptions) as CreateUserRequestInterface;

      const createdUserResponse = await this.usersService.createUser(body);

      return res.status(201).json(createdUserResponse);
    } catch (error) {
      this.loggerService.error(this.TAG, 'Create user request failed', error);
      return res.status(400).json({
        message: this.getErrorMessage(error, 'Failed to create user'),
      });
    }
  };

}
