import { isEmpty, isNil } from 'lodash-es';
import moment from 'moment-timezone';
import { Container, Singleton } from 'typescript-ioc';
import { EntityManager } from 'typeorm';

import { DefaultPreferenceEntity } from '@/db/entities/default-preference.entity';
import { QuietHoursEntity } from '@/db/entities/quiet-hours.entity';
import { UserPreferenceEntity } from '@/db/entities/user-preference.entity';
import { UserEntity } from '@/db/entities/user.entity';
import { BaseService } from '@/services/app/base.service';
import { NotificationTypeEnum } from '@/types/preferences/enums/notification-type.enum';
import { PreferencesGroupByEnum } from '@/types/preferences/enums/preferences-group-by.enum';
import { PreferencesGroupingService } from '@/services/preferences/preferences-grouping.service';
import type { QuietHoursCommandInterface } from '@/types/preferences/interfaces/quiet-hours-command.interface';
import type { QuietHoursStateInterface } from '@/types/preferences/interfaces/quiet-hours-state.interface';
import type { SetPreferenceCommandInterface } from '@/types/preferences/interfaces/set-preference-command.interface';
import type { UpdatePreferencesRequestInterface } from '@/types/preferences/interfaces/update-preferences-request.interface';
import type {
  PreferenceStateInterface,
  QuietHoursResponseInterface,
  UserPreferencesResponseInterface,
} from '@/types/preferences/interfaces/user-preferences-response.interface';

@Singleton
export class PreferencesService extends BaseService {
  private readonly TAG = 'PreferencesService';

  private readonly preferencesGroupingService = Container.get(PreferencesGroupingService);

  /**
   * Возвращает предпочтения пользователя с дефолтами и override.
   * @param userId - Идентификатор пользователя.
   * @returns Эффективные и пользовательские настройки.
   */
  public getUserPreferences = async (
    userId: number,
    groupBy: PreferencesGroupByEnum = PreferencesGroupByEnum.NOTIFICATION_TYPE,
  ): Promise<UserPreferencesResponseInterface> => {
    await this.ensureUser(userId);

    const manager = this.databaseService.getManager();

    const defaultPreferenceRepository = manager.getRepository(DefaultPreferenceEntity);
    const userPreferenceRepository = manager.getRepository(UserPreferenceEntity);
    const quietHoursRepository = manager.getRepository(QuietHoursEntity);

    const [defaultPreferences, userOverrides, quietHoursEntity] = await Promise.all([
      defaultPreferenceRepository.find(),
      userPreferenceRepository.find({
        where: {
          user: {
            id: userId,
          },
        },
      }),
      quietHoursRepository.findOne({
        where: {
          user: {
            id: userId,
          },
        },
      }),
    ]);

    const userOverridesMap = new Map(
      userOverrides.map((userPreferenceEntity) => {
        const key = this.getPreferenceKey(userPreferenceEntity.notificationType, userPreferenceEntity.channel);
        return [key, userPreferenceEntity.enabled];
      }),
    );

    const effectivePreferences: PreferenceStateInterface[] = defaultPreferences.map((defaultPreferenceEntity) => {
      const key = this.getPreferenceKey(defaultPreferenceEntity.notificationType, defaultPreferenceEntity.channel);
      const enabled = userOverridesMap.has(key)
        ? Boolean(userOverridesMap.get(key))
        : defaultPreferenceEntity.enabled;

      return {
        notificationType: defaultPreferenceEntity.notificationType,
        channel: defaultPreferenceEntity.channel,
        enabled,
      };
    });

    return {
      groupBy,
      preferences: this.preferencesGroupingService.group(effectivePreferences, groupBy),
      quietHours: this.toQuietHoursResponse(quietHoursEntity),
    };
  };

  /**
   * Обновляет пользовательские предпочтения и quiet hours с идемпотентностью по состоянию.
   * @param userId - Идентификатор пользователя.
   * @param updatePreferencesRequest - Команда обновления предпочтений.
   * @returns Актуальное состояние предпочтений пользователя.
   */
  public updatePreferences = async (
    userId: number,
    updatePreferencesRequest: UpdatePreferencesRequestInterface,
    groupBy: PreferencesGroupByEnum = PreferencesGroupByEnum.NOTIFICATION_TYPE,
  ): Promise<UserPreferencesResponseInterface> => {
    await this.ensureUser(userId);

    const { preferences, quietHours } = updatePreferencesRequest;
    const setPreferenceCommands = preferences
      ? this.preferencesGroupingService.flattenSparse(preferences, groupBy)
      : [];
    const manager = this.databaseService.getManager();

    await manager.transaction(async (transactionEntityManager) => {
      if (!isEmpty(setPreferenceCommands)) {
        for (const setPreferenceCommand of setPreferenceCommands) {
          await this.applySetPreference(userId, setPreferenceCommand, transactionEntityManager);
        }
      }

      if (quietHours === null) {
        await this.removeQuietHours(userId, transactionEntityManager);
      } else if (!isNil(quietHours)) {
        await this.applyQuietHours(userId, quietHours, transactionEntityManager);
      }
    });

    return this.getUserPreferences(userId, groupBy);
  };

  /**
   * Возвращает effective-enabled для пары type/channel.
   * @param userId - Идентификатор пользователя.
   * @param notificationType - Тип уведомления.
   * @param channel - Канал отправки.
   * @returns Флаг разрешения после применения override и дефолта.
   */
  public getEffectiveEnabled = async (
    userId: number,
    notificationType: NotificationTypeEnum,
    channel: SetPreferenceCommandInterface['channel'],
  ): Promise<boolean> => {
    await this.ensureUser(userId);

    const manager = this.databaseService.getManager();

    const userPreferenceRepository = manager.getRepository(UserPreferenceEntity);
    const defaultPreferenceRepository = manager.getRepository(DefaultPreferenceEntity);

    const [userPreferenceEntity, defaultPreferenceEntity] = await Promise.all([
      userPreferenceRepository.findOne({
        where: {
          user: {
            id: userId,
          },
          notificationType,
          channel,
        },
      }),
      defaultPreferenceRepository.findOne({
        where: {
          notificationType,
          channel,
        },
      }),
    ]);

    if (!isNil(userPreferenceEntity)) {
      return userPreferenceEntity.enabled;
    }

    return defaultPreferenceEntity?.enabled ?? false;
  };

  /**
   * Возвращает quiet hours пользователя.
   * @param userId - Идентификатор пользователя.
   * @returns Quiet hours или null, если не задано.
   */
  public getQuietHours = async (userId: number): Promise<QuietHoursEntity | null> => {
    await this.ensureUser(userId);

    const manager = this.databaseService.getManager();

    const quietHoursRepository = manager.getRepository(QuietHoursEntity);

    return quietHoursRepository.findOne({
      where: {
        user: {
          id: userId,
        },
      },
    });
  };

  /**
   * Проверяет, что пользователь существует, и создаёт его при отсутствии.
   * @param userId - Идентификатор пользователя.
   * @returns Promise завершения операции.
   */
  private ensureUser = async (userId: number): Promise<void> => {
    const manager = this.databaseService.getManager();

    const userRepository = manager.getRepository(UserEntity);

    const existingUserEntity = await userRepository.findOne({
      where: {
        id: userId,
      },
    });

    if (isNil(existingUserEntity)) {
      throw new Error('User not found');
    }
  };

  /**
   * Применяет изменение настройки для одного type/channel.
   * @param userId - Идентификатор пользователя.
   * @param setPreferenceCommand - Команда изменения.
   * @param entityManager - Транзакционный entity manager.
   * @returns Promise завершения операции.
   */
  private applySetPreference = async (
    userId: number,
    setPreferenceCommand: SetPreferenceCommandInterface,
    entityManager: EntityManager,
  ): Promise<void> => {
    const userPreferenceRepository = entityManager.getRepository(UserPreferenceEntity);
    const { notificationType, channel, enabled } = setPreferenceCommand;
    const existingUserPreferenceEntity = await userPreferenceRepository.findOne({
      where: {
        user: {
          id: userId,
        },
        notificationType,
        channel,
      },
    });

    if (!isNil(existingUserPreferenceEntity) && existingUserPreferenceEntity.enabled === enabled) {
      this.loggerService.info(this.TAG, 'Preference update skipped (no changes)', {
        userId,
        notificationType,
        channel,
        enabled,
      });
      return;
    }

    if (isNil(existingUserPreferenceEntity)) {
      const createdUserPreferenceEntity = userPreferenceRepository.create({
        user: {
          id: userId,
        },
        notificationType,
        channel,
        enabled,
      });
      await userPreferenceRepository.save(createdUserPreferenceEntity);
    } else {
      existingUserPreferenceEntity.enabled = enabled;
      await userPreferenceRepository.save(existingUserPreferenceEntity);
    }

    this.loggerService.info(this.TAG, 'Preference changed', {
      userId,
      notificationType,
      channel,
      enabled,
    });
  };

  /**
   * Удаляет quiet hours пользователя (идемпотентно, если записи нет).
   * @param userId - Идентификатор пользователя.
   * @param entityManager - Транзакционный entity manager.
   * @returns Promise завершения операции.
   */
  private removeQuietHours = async (userId: number, entityManager: EntityManager): Promise<void> => {
    const quietHoursRepository = entityManager.getRepository(QuietHoursEntity);
    const existingQuietHoursEntity = await quietHoursRepository.findOne({
      where: {
        user: {
          id: userId,
        },
      },
    });

    if (isNil(existingQuietHoursEntity)) {
      this.loggerService.info(this.TAG, 'Quiet hours removal skipped (not set)', { userId });
      return;
    }

    await quietHoursRepository.remove(existingQuietHoursEntity);

    this.loggerService.info(this.TAG, 'Quiet hours removed', { userId });
  };

  /**
   * Применяет quiet hours команду с проверкой валидности и идемпотентным no-op.
   * @param userId - Идентификатор пользователя.
   * @param quietHoursCommand - Команда quiet hours.
   * @param entityManager - Транзакционный entity manager.
   * @returns Promise завершения операции.
   */
  private applyQuietHours = async (
    userId: number,
    quietHoursCommand: QuietHoursCommandInterface,
    entityManager: EntityManager,
  ): Promise<void> => {
    const quietHoursRepository = entityManager.getRepository(QuietHoursEntity);
    const { timezone, startTime, endTime, appliesToTypes } = quietHoursCommand;

    if (!moment.tz.zone(timezone)) {
      throw new Error('Invalid timezone value');
    }

    if (!this.isTimeValueValid(startTime) || !this.isTimeValueValid(endTime)) {
      throw new Error('Invalid quiet hours time format. Expected HH:mm.');
    }

    const { applyMarketing, applyTransactional, applyContent } = appliesToTypes.reduce((acc, notificationType) => {
      switch (notificationType) {
      case NotificationTypeEnum.MARKETING:
        acc.applyMarketing = true;
        break;
      case NotificationTypeEnum.TRANSACTIONAL:
        acc.applyTransactional = true;
        break;
      case NotificationTypeEnum.CONTENT:
        acc.applyContent = true;
        break;
      default:
        break;
      }
      return acc;
    },
    {
      applyMarketing: false,
      applyTransactional: false,
      applyContent: false,
    },
    );

    const existingQuietHoursEntity = await quietHoursRepository.findOne({
      where: {
        user: {
          id: userId,
        },
      },
    });
    const quietHoursState: QuietHoursStateInterface = {
      timezone,
      startTime,
      endTime,
      applyMarketing,
      applyTransactional,
      applyContent,
    };

    if (!isNil(existingQuietHoursEntity) && this.isQuietHoursStateEqual(existingQuietHoursEntity, quietHoursState)) {
      this.loggerService.info(this.TAG, 'Quiet hours update skipped (no changes)', {
        userId,
        timezone,
        startTime,
        endTime,
        appliesToTypes,
      });
      return;
    }

    if (isNil(existingQuietHoursEntity)) {
      const createdQuietHoursEntity = quietHoursRepository.create({
        user: {
          id: userId,
        },
        timezone,
        startTime,
        endTime,
        applyMarketing,
        applyTransactional,
        applyContent,
      });
      await quietHoursRepository.save(createdQuietHoursEntity);
    } else {
      existingQuietHoursEntity.timezone = timezone;
      existingQuietHoursEntity.startTime = startTime;
      existingQuietHoursEntity.endTime = endTime;
      existingQuietHoursEntity.applyMarketing = applyMarketing;
      existingQuietHoursEntity.applyTransactional = applyTransactional;
      existingQuietHoursEntity.applyContent = applyContent;
      await quietHoursRepository.save(existingQuietHoursEntity);
    }

    this.loggerService.info(this.TAG, 'Quiet hours changed', {
      userId,
      timezone,
      startTime,
      endTime,
      appliesToTypes,
    });
  };

  /**
   * Формирует уникальный ключ для preference-map.
   * @param notificationType - Тип уведомления.
   * @param channel - Канал отправки.
   * @returns Строковый ключ.
   */
  private getPreferenceKey = (
    notificationType: NotificationTypeEnum,
    channel: SetPreferenceCommandInterface['channel'],
  ): string => `${notificationType}__${channel}`;

  /**
   * Преобразует сущность quiet hours в DTO.
   * @param quietHoursEntity - Сущность quiet hours.
   * @returns DTO quiet hours либо null.
   */
  private toQuietHoursResponse = (quietHoursEntity: QuietHoursEntity | null): QuietHoursResponseInterface | null => {
    if (isNil(quietHoursEntity)) {
      return null;
    }

    const appliesToTypes: NotificationTypeEnum[] = [];

    if (quietHoursEntity.applyMarketing) {
      appliesToTypes.push(NotificationTypeEnum.MARKETING);
    }
    if (quietHoursEntity.applyTransactional) {
      appliesToTypes.push(NotificationTypeEnum.TRANSACTIONAL);
    }
    if (quietHoursEntity.applyContent) {
      appliesToTypes.push(NotificationTypeEnum.CONTENT);
    }

    return {
      timezone: quietHoursEntity.timezone,
      startTime: this.toHourMinuteValue(quietHoursEntity.startTime),
      endTime: this.toHourMinuteValue(quietHoursEntity.endTime),
      appliesToTypes,
    };
  };

  /**
   * Сравнивает текущее состояние quiet hours с входными значениями.
   * @param quietHoursEntity - Текущее состояние quiet hours пользователя.
   * @param quietHoursState - Новое состояние quiet hours для сравнения.
   * @returns true, если состояние не изменилось.
   */
  private isQuietHoursStateEqual = (
    quietHoursEntity: QuietHoursEntity,
    quietHoursState: QuietHoursStateInterface,
  ): boolean => {
    return quietHoursEntity.timezone === quietHoursState.timezone
      && this.toHourMinuteValue(quietHoursEntity.startTime) === quietHoursState.startTime
      && this.toHourMinuteValue(quietHoursEntity.endTime) === quietHoursState.endTime
      && quietHoursEntity.applyMarketing === quietHoursState.applyMarketing
      && quietHoursEntity.applyTransactional === quietHoursState.applyTransactional
      && quietHoursEntity.applyContent === quietHoursState.applyContent;
  };

  /**
   * Валидирует формат времени HH:mm.
   * @param timeValue - Значение времени.
   * @returns true, если формат корректен.
   */
  private isTimeValueValid = (timeValue: string): boolean => moment(timeValue, 'HH:mm', true).isValid();

  /**
   * Нормализует SQL time до формата HH:mm.
   * @param timeValue - Значение времени из БД.
   * @returns Время в формате HH:mm.
   */
  private toHourMinuteValue = (timeValue: string): string => timeValue.slice(0, 5);
}
