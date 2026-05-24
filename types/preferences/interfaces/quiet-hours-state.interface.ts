import type { TimezoneEnum } from '@/types/preferences/enums/timezone.enum';

export interface QuietHoursStateInterface {
  /** Timezone */
  timezone: TimezoneEnum;
  /** Start time */
  startTime: string;
  /** End time */
  endTime: string;
  /** Apply marketing */
  applyMarketing: boolean;
  /** Apply transactional */
  applyTransactional: boolean;
  /** Apply content */
  applyContent: boolean;
}
