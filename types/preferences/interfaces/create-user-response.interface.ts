import type { TimezoneEnum } from '@/types/preferences/enums/timezone.enum';

export interface CreateUserResponseInterface {
  /** Generated user ID */
  id: number;
  /** User timezone */
  timezone: TimezoneEnum;
}
