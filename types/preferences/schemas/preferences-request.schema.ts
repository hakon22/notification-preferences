import {
  array,
  mixed,
  number,
  object,
  ObjectSchema,
  string,
  type TestContext,
} from 'yup';

import { ChannelEnum } from '@/types/preferences/enums/channel.enum';
import { NotificationTypeEnum } from '@/types/preferences/enums/notification-type.enum';
import { PreferencesGroupByEnum } from '@/types/preferences/enums/preferences-group-by.enum';
import { TimezoneEnumValues, type TimezoneEnum } from '@/types/preferences/enums/timezone.enum';
import type { UpdatePreferencesRequestInterface } from '@/types/preferences/interfaces/update-preferences-request.interface';

export const userIdParamsSchema = object({
  id: number()
    .typeError('id must be a number')
    .integer('id must be an integer')
    .positive('id must be positive')
    .required('id is required'),
}).noUnknown(true);

const notificationTypeValues = Object.values(NotificationTypeEnum);
const channelValues = Object.values(ChannelEnum);

const isRecord = (value: unknown): value is Record<string, unknown> => (
  typeof value === 'object' && value !== null && !Array.isArray(value)
);

const validatePreferenceLeaf = (value: unknown, path: string, context: TestContext): boolean | ReturnType<TestContext['createError']> => {
  if (!isRecord(value)) {
    return context.createError({ message: `${path} must be an object with enabled`, path: context.path });
  }

  const unknownKeys = Object.keys(value).filter((key) => key !== 'enabled');
  if (unknownKeys.length > 0) {
    return context.createError({ message: `${path} contains unknown keys`, path: context.path });
  }

  if (typeof value.enabled !== 'boolean') {
    return context.createError({ message: `${path}.enabled must be a boolean`, path: context.path });
  }

  return true;
};

const validateSparsePreferencesByNotificationType = (
  value: unknown,
  context: TestContext,
): boolean | ReturnType<TestContext['createError']> => {
  if (value === undefined) {
    return true;
  }

  if (!isRecord(value)) {
    return context.createError({ message: 'preferences must be an object', path: context.path });
  }

  for (const [notificationType, channelsByType] of Object.entries(value)) {
    if (!notificationTypeValues.includes(notificationType as NotificationTypeEnum)) {
      return context.createError({ message: `Unknown notificationType "${notificationType}"`, path: context.path });
    }

    if (!isRecord(channelsByType)) {
      return context.createError({
        message: `preferences.${notificationType} must be an object`,
        path: context.path,
      });
    }

    for (const [channel, preferenceEnabled] of Object.entries(channelsByType)) {
      if (!channelValues.includes(channel as ChannelEnum)) {
        return context.createError({ message: `Unknown channel "${channel}"`, path: context.path });
      }

      const leafValidation = validatePreferenceLeaf(
        preferenceEnabled,
        `preferences.${notificationType}.${channel}`,
        context,
      );
      if (leafValidation !== true) {
        return leafValidation;
      }
    }
  }

  return true;
};

const validateSparsePreferencesByChannel = (
  value: unknown,
  context: TestContext,
): boolean | ReturnType<TestContext['createError']> => {
  if (value === undefined) {
    return true;
  }

  if (!isRecord(value)) {
    return context.createError({ message: 'preferences must be an object', path: context.path });
  }

  for (const [channel, typesByChannel] of Object.entries(value)) {
    if (!channelValues.includes(channel as ChannelEnum)) {
      return context.createError({ message: `Unknown channel "${channel}"`, path: context.path });
    }

    if (!isRecord(typesByChannel)) {
      return context.createError({
        message: `preferences.${channel} must be an object`,
        path: context.path,
      });
    }

    for (const [notificationType, preferenceEnabled] of Object.entries(typesByChannel)) {
      if (!notificationTypeValues.includes(notificationType as NotificationTypeEnum)) {
        return context.createError({ message: `Unknown notificationType "${notificationType}"`, path: context.path });
      }

      const leafValidation = validatePreferenceLeaf(
        preferenceEnabled,
        `preferences.${channel}.${notificationType}`,
        context,
      );
      if (leafValidation !== true) {
        return leafValidation;
      }
    }
  }

  return true;
};

const quietHoursSchema = object({
  timezone: mixed<TimezoneEnum>()
    .oneOf(TimezoneEnumValues, 'Invalid timezone value')
    .required('timezone is required'),
  startTime: string()
    .matches(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Invalid quiet hours time format. Expected HH:mm.')
    .required('startTime is required'),
  endTime: string()
    .matches(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Invalid quiet hours time format. Expected HH:mm.')
    .required('endTime is required'),
  appliesToTypes: array()
    .of(
      mixed<NotificationTypeEnum>()
        .oneOf(notificationTypeValues, 'Invalid quietHours.appliesToTypes value')
        .required(),
    )
    .required('appliesToTypes is required'),
}).noUnknown(true).default(undefined);

const buildUpdatePreferencesRequestSchema = (
  groupBy: PreferencesGroupByEnum,
): ObjectSchema<UpdatePreferencesRequestInterface> => {
  const preferencesSchema = mixed()
    .notRequired()
    .test(
      'sparse-preferences',
      'Invalid preferences',
      function validatePreferences(value) {
        if (groupBy === PreferencesGroupByEnum.CHANNEL) {
          return validateSparsePreferencesByChannel(value, this);
        }

        return validateSparsePreferencesByNotificationType(value, this);
      },
    );

  return object({
    preferences: preferencesSchema,
    quietHours: quietHoursSchema.nullable().optional(),
  }).noUnknown(true) as ObjectSchema<UpdatePreferencesRequestInterface>;
};

export const getUpdatePreferencesRequestSchema = (
  groupBy: PreferencesGroupByEnum = PreferencesGroupByEnum.NOTIFICATION_TYPE,
): ObjectSchema<UpdatePreferencesRequestInterface> => buildUpdatePreferencesRequestSchema(groupBy);
