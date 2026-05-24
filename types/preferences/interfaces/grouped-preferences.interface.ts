import type { ChannelEnum } from '@/types/preferences/enums/channel.enum';
import type { NotificationTypeEnum } from '@/types/preferences/enums/notification-type.enum';

export interface PreferenceEnabledInterface {
  /** Enabled */
  enabled: boolean;
}

export type PreferencesByNotificationTypeInterface = Record<
  NotificationTypeEnum,
  Record<ChannelEnum, PreferenceEnabledInterface>
>;

export type PreferencesByChannelInterface = Record<
  ChannelEnum,
  Record<NotificationTypeEnum, PreferenceEnabledInterface>
>;

export type SparsePreferencesByNotificationTypeInterface = Partial<
  Record<NotificationTypeEnum, Partial<Record<ChannelEnum, PreferenceEnabledInterface>>>
>;

export type SparsePreferencesByChannelInterface = Partial<
  Record<ChannelEnum, Partial<Record<NotificationTypeEnum, PreferenceEnabledInterface>>>
>;

export type SparsePreferencesInterface =
  | SparsePreferencesByNotificationTypeInterface
  | SparsePreferencesByChannelInterface;
