import type { ChannelEnum } from '@/types/preferences/enums/channel.enum';
import type { NotificationTypeEnum } from '@/types/preferences/enums/notification-type.enum';
import type { RegionEnum } from '@/types/preferences/enums/region.enum';

export interface EvaluateRequestInterface {
  /** User ID */
  userId: number;
  /** Notification type */
  notificationType: NotificationTypeEnum;
  /** Channel */
  channel: ChannelEnum;
  /** Region */
  region: RegionEnum;
  /** Datetime */
  datetime: string;
}
