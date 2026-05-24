import { object, ObjectSchema, mixed } from 'yup';

import { TimezoneEnumValues, type TimezoneEnum } from '@/types/preferences/enums/timezone.enum';
import type { CreateUserRequestInterface } from '@/types/preferences/interfaces/create-user-request.interface';

export const createUserRequestSchema: ObjectSchema<CreateUserRequestInterface> = object({
  timezone: mixed<TimezoneEnum>()
    .oneOf(TimezoneEnumValues, 'Invalid timezone value')
    .optional(),
}).noUnknown(true);
