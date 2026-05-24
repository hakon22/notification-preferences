import { ValidationError, type ValidateOptions } from 'yup';

import { BaseService } from '@/services/app/base.service';

export abstract class BaseController extends BaseService {
  protected readonly validateOptions: ValidateOptions = {
    abortEarly: false,
    stripUnknown: true,
  };

  /**
   * Формирует человекочитаемую ошибку валидации.
   * @param error - Ошибка при обработке запроса.
   * @param fallbackMessage - Сообщение по умолчанию.
   * @returns Сообщение для ответа API.
   */
  protected getErrorMessage = (error: unknown, fallbackMessage: string): string => {
    if (error instanceof ValidationError) {
      return error.errors.join('; ');
    }
    if (error instanceof Error) {
      return error.message;
    }
    return fallbackMessage;
  };
}
