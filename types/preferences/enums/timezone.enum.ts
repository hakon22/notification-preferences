import moment from 'moment-timezone';

/**
 * Полный список IANA timezone, поддерживаемый moment-timezone в рантайме.
 * Примеры: UTC, Europe/Berlin, Asia/Tokyo, America/New_York.
 */
export const TimezoneEnumValues = moment.tz.names();

export type TimezoneEnum = (typeof TimezoneEnumValues)[number];
