import type { TimezoneEnum } from '@/types/preferences/enums/timezone.enum';

export interface CreateUserRequestInterface {
  /** User timezone */
  timezone?: TimezoneEnum;
}
