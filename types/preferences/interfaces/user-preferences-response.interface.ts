import type { PreferencesGroupByEnum } from '@/types/preferences/enums/preferences-group-by.enum';
import type { ChannelEnum } from '@/types/preferences/enums/channel.enum';
import type { NotificationTypeEnum } from '@/types/preferences/enums/notification-type.enum';
import type { TimezoneEnum } from '@/types/preferences/enums/timezone.enum';
import type {
  PreferencesByChannelInterface,
  PreferencesByNotificationTypeInterface,
} from '@/types/preferences/interfaces/grouped-preferences.interface';

/** Flat preference row (internal) */
export interface PreferenceStateInterface {
  /** Notification type */
  notificationType: NotificationTypeEnum;
  /** Channel */
  channel: ChannelEnum;
  /** Enabled */
  enabled: boolean;
}

export interface QuietHoursResponseInterface {
  /** Timezone */
  timezone: TimezoneEnum;
  /** Start time */
  startTime: string;
  /** End time */
  endTime: string;
  /** Applies to types */
  appliesToTypes: NotificationTypeEnum[];
}

export interface UserPreferencesResponseInterface {
  /** Response grouping mode */
  groupBy: PreferencesGroupByEnum;
  /** Effective preferences (grouped, full matrix) */
  preferences: PreferencesByNotificationTypeInterface | PreferencesByChannelInterface;
  /** Quiet hours */
  quietHours: QuietHoursResponseInterface | null;
}
