import { mixed, object, ObjectSchema } from 'yup';

import { PreferencesGroupByEnum } from '@/types/preferences/enums/preferences-group-by.enum';

export interface PreferencesQueryInterface {
  /** Response grouping mode */
  groupBy?: PreferencesGroupByEnum;
}

export const preferencesQuerySchema: ObjectSchema<PreferencesQueryInterface> = object({
  groupBy: mixed<PreferencesGroupByEnum>()
    .oneOf(Object.values(PreferencesGroupByEnum), 'Invalid groupBy value')
    .optional()
    .default(PreferencesGroupByEnum.NOTIFICATION_TYPE),
}).noUnknown(true);
