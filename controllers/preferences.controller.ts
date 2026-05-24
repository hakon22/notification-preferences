import { Container, Singleton } from 'typescript-ioc';
import type { Request, Response } from 'express';

import { BaseController } from '@/controllers/base.controller';
import { PreferencesService } from '@/services/preferences/preferences.service';
import { preferencesQuerySchema } from '@/types/preferences/schemas/preferences-query.schema';
import { getUpdatePreferencesRequestSchema, userIdParamsSchema } from '@/types/preferences/schemas/preferences-request.schema';
import { PreferencesGroupByEnum } from '@/types/preferences/enums/preferences-group-by.enum';
import type { UpdatePreferencesRequestInterface } from '@/types/preferences/interfaces/update-preferences-request.interface';

@Singleton
export class PreferencesController extends BaseController {
  private readonly TAG = 'PreferencesController';

  private readonly preferencesService = Container.get(PreferencesService);

  /**
   * Обрабатывает получение предпочтений пользователя.
   * @param request - HTTP запрос.
   * @param response - HTTP ответ.
   * @returns HTTP ответ с предпочтениями.
   */
  public getUserPreferences = async (req: Request, res: Response): Promise<Response> => {
    try {
      const { id: userId } = await userIdParamsSchema.validate(req.params, this.validateOptions);

      const { groupBy = PreferencesGroupByEnum.NOTIFICATION_TYPE } = await preferencesQuerySchema.validate(req.query, this.validateOptions);

      const userPreferencesResponse = await this.preferencesService.getUserPreferences(userId, groupBy);

      return res.status(200).json(userPreferencesResponse);
    } catch (error) {
      this.loggerService.error(this.TAG, 'Get preferences request failed', error);
      return res.status(400).json({
        message: this.getErrorMessage(error, 'Failed to get preferences'),
      });
    }
  };

  /**
   * Обрабатывает изменение предпочтений пользователя.
   * @param request - HTTP запрос.
   * @param response - HTTP ответ.
   * @returns HTTP ответ с актуальным состоянием.
   */
  public updateUserPreferences = async (req: Request, res: Response): Promise<Response> => {
    try {
      const { id: userId } = await userIdParamsSchema.validate(req.params, this.validateOptions);

      const { groupBy = PreferencesGroupByEnum.NOTIFICATION_TYPE } = await preferencesQuerySchema.validate(req.query, this.validateOptions);

      const body = await getUpdatePreferencesRequestSchema(groupBy).validate(
        req.body,
        this.validateOptions,
      ) as UpdatePreferencesRequestInterface;

      const updatedUserPreferences = await this.preferencesService.updatePreferences(userId, body, groupBy);

      return res.status(200).json(updatedUserPreferences);
    } catch (error) {
      this.loggerService.error(this.TAG, 'Update preferences request failed', error);
      return res.status(400).json({
        message: this.getErrorMessage(error, 'Failed to update preferences'),
      });
    }
  };

}
