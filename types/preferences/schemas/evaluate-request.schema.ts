import { mixed, number, object, ObjectSchema, string } from 'yup';

import { ChannelEnum } from '@/types/preferences/enums/channel.enum';
import { NotificationTypeEnum } from '@/types/preferences/enums/notification-type.enum';
import { RegionEnum } from '@/types/preferences/enums/region.enum';
import type { EvaluateRequestInterface } from '@/types/preferences/interfaces/evaluate-request.interface';

export const evaluateRequestSchema: ObjectSchema<EvaluateRequestInterface> = object({
  userId: number()
    .typeError('userId must be a number')
    .integer('userId must be an integer')
    .positive('userId must be positive')
    .required('userId is required'),
  notificationType: mixed<NotificationTypeEnum>()
    .oneOf(Object.values(NotificationTypeEnum), 'Invalid notificationType value')
    .required('notificationType is required'),
  channel: mixed<ChannelEnum>()
    .oneOf(Object.values(ChannelEnum), 'Invalid channel value')
    .required('channel is required'),
  region: mixed<RegionEnum>()
    .oneOf(Object.values(RegionEnum), 'Invalid region value')
    .required('region is required'),
  datetime: string()
    .required('datetime is required')
    .test(
      'datetime-is-iso',
      'datetime should be valid ISO date string',
      (value) => Boolean(value) && !Number.isNaN(Date.parse(String(value))),
    ),
}).noUnknown(true);
