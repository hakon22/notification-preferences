import { DefaultPreferenceEntity } from '@/db/entities/default-preference.entity';
import { GlobalPolicyEntity } from '@/db/entities/global-policy.entity';
import { QuietHoursEntity } from '@/db/entities/quiet-hours.entity';
import { UserPreferenceEntity } from '@/db/entities/user-preference.entity';
import { UserEntity } from '@/db/entities/user.entity';

export const entities = [
  UserEntity,
  DefaultPreferenceEntity,
  UserPreferenceEntity,
  GlobalPolicyEntity,
  QuietHoursEntity,
];
