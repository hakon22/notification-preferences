import { Singleton } from 'typescript-ioc';

import { ChannelEnum } from '@/types/preferences/enums/channel.enum';
import { NotificationTypeEnum } from '@/types/preferences/enums/notification-type.enum';
import { PreferencesGroupByEnum } from '@/types/preferences/enums/preferences-group-by.enum';
import type {
  PreferencesByChannelInterface,
  PreferencesByNotificationTypeInterface,
  SparsePreferencesByChannelInterface,
  SparsePreferencesByNotificationTypeInterface,
  SparsePreferencesInterface,
} from '@/types/preferences/interfaces/grouped-preferences.interface';
import type { SetPreferenceCommandInterface } from '@/types/preferences/interfaces/set-preference-command.interface';
import type { PreferenceStateInterface } from '@/types/preferences/interfaces/user-preferences-response.interface';

@Singleton
export class PreferencesGroupingService {
  private readonly notificationTypeValues = Object.values(NotificationTypeEnum) as NotificationTypeEnum[];

  private readonly channelValues = Object.values(ChannelEnum) as ChannelEnum[];

  /**
   * Группирует плоский список предпочтений по notification type.
   * @param preferences - Плоский список предпочтений.
   * @returns Предпочтения, сгруппированные по типу уведомления.
   */
  public groupByNotificationType = (preferences: PreferenceStateInterface[]): PreferencesByNotificationTypeInterface => {
    const groupedPreferences = this.createEmptyByNotificationType();

    preferences.forEach((preference) => {
      groupedPreferences[preference.notificationType][preference.channel] = {
        enabled: preference.enabled,
      };
    });

    return groupedPreferences;
  };

  /**
   * Группирует плоский список предпочтений по channel.
   * @param preferences - Плоский список предпочтений.
   * @returns Предпочтения, сгруппированные по каналу.
   */
  public groupByChannel = (preferences: PreferenceStateInterface[]): PreferencesByChannelInterface => {
    const groupedPreferences = this.createEmptyByChannel();

    preferences.forEach((preference) => {
      groupedPreferences[preference.channel][preference.notificationType] = {
        enabled: preference.enabled,
      };
    });

    return groupedPreferences;
  };

  /**
   * Форматирует плоский список предпочтений в выбранную группировку.
   * @param preferences - Плоский список предпочтений.
   * @param groupBy - Режим группировки.
   * @returns Сгруппированные preferences.
   */
  public group = (
    preferences: PreferenceStateInterface[],
    groupBy: PreferencesGroupByEnum,
  ): PreferencesByNotificationTypeInterface | PreferencesByChannelInterface => {
    if (groupBy === PreferencesGroupByEnum.CHANNEL) {
      return this.groupByChannel(preferences);
    }

    return this.groupByNotificationType(preferences);
  };

  /**
   * Разворачивает sparse preferences, сгруппированные по channel, в команды.
   * @param preferences - Sparse preferences по каналу.
   * @returns Команды set preference.
   */
  public flattenSparseByChannel = (preferences: SparsePreferencesByChannelInterface): SetPreferenceCommandInterface[] => {
    const commands: SetPreferenceCommandInterface[] = [];

    Object.entries(preferences).forEach(([channel, typesByChannel]) => {
      if (!typesByChannel) {
        return;
      }

      Object.entries(typesByChannel).forEach(([notificationType, preferenceEnabled]) => {
        if (!preferenceEnabled) {
          return;
        }

        commands.push({
          channel: channel as ChannelEnum,
          notificationType: notificationType as NotificationTypeEnum,
          enabled: preferenceEnabled.enabled,
        });
      });
    });

    return commands;
  };

  /**
   * Разворачивает sparse preferences, сгруппированные по notification type, в команды.
   * @param preferences - Sparse preferences по типу уведомления.
   * @returns Команды set preference.
   */
  public flattenSparseByNotificationType = (
    preferences: SparsePreferencesByNotificationTypeInterface,
  ): SetPreferenceCommandInterface[] => {
    const commands: SetPreferenceCommandInterface[] = [];

    Object.entries(preferences).forEach(([notificationType, channelsByType]) => {
      if (!channelsByType) {
        return;
      }

      Object.entries(channelsByType).forEach(([channel, preferenceEnabled]) => {
        if (!preferenceEnabled) {
          return;
        }

        commands.push({
          notificationType: notificationType as NotificationTypeEnum,
          channel: channel as ChannelEnum,
          enabled: preferenceEnabled.enabled,
        });
      });
    });

    return commands;
  };

  /**
   * Разворачивает sparse preferences в команды с учётом groupBy.
   * @param preferences - Sparse grouped preferences.
   * @param groupBy - Режим группировки тела запроса.
   * @returns Команды set preference.
   */
  public flattenSparse = (preferences: SparsePreferencesInterface, groupBy: PreferencesGroupByEnum): SetPreferenceCommandInterface[] => {
    if (groupBy === PreferencesGroupByEnum.CHANNEL) {
      return this.flattenSparseByChannel(preferences as SparsePreferencesByChannelInterface);
    }

    return this.flattenSparseByNotificationType(preferences as SparsePreferencesByNotificationTypeInterface);
  };

  private buildRecordFromEnumValues = <K extends string, V>(keys: readonly K[], buildValue: (key: K) => V): Record<K, V> => {
    const record = {} as Record<K, V>;

    keys.forEach((key) => {
      record[key] = buildValue(key);
    });

    return record;
  };

  private createChannelsMap = (): Record<ChannelEnum, { enabled: boolean }> => this.buildRecordFromEnumValues(
    this.channelValues,
    () => ({ enabled: false }),
  );

  private createNotificationTypesMap = (): Record<NotificationTypeEnum, { enabled: boolean }> => this.buildRecordFromEnumValues(
    this.notificationTypeValues,
    () => ({ enabled: false }),
  );

  private createEmptyByNotificationType = (): PreferencesByNotificationTypeInterface => this.buildRecordFromEnumValues(
    this.notificationTypeValues,
    () => this.createChannelsMap(),
  );

  private createEmptyByChannel = (): PreferencesByChannelInterface => this.buildRecordFromEnumValues(
    this.channelValues,
    () => this.createNotificationTypesMap(),
  );
}
