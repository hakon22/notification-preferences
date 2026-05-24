import type { ChannelEnum } from '@/types/preferences/enums/channel.enum';
import type { NotificationTypeEnum } from '@/types/preferences/enums/notification-type.enum';

export interface SetPreferenceCommandInterface {
  /** Notification type */
  notificationType: NotificationTypeEnum;
  /** Channel */
  channel: ChannelEnum;
  /** Enabled */
  enabled: boolean;
}
