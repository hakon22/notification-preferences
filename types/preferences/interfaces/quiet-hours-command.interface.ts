import type { NotificationTypeEnum } from '@/types/preferences/enums/notification-type.enum';
import type { TimezoneEnum } from '@/types/preferences/enums/timezone.enum';

export interface QuietHoursCommandInterface {
  /** Timezone */
  timezone: TimezoneEnum;
  /** Start time */
  startTime: string;
  /** End time */
  endTime: string;
  /** Applies to types */
  appliesToTypes: NotificationTypeEnum[];
}
