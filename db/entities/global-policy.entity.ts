import {
  BaseEntity,
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';

import { ChannelEnum } from '@/types/preferences/enums/channel.enum';
import { NotificationTypeEnum } from '@/types/preferences/enums/notification-type.enum';
import { PolicyDecisionEnum } from '@/types/preferences/enums/policy-decision.enum';
import { RegionEnum } from '@/types/preferences/enums/region.enum';

// Определяем тип столбца enum или varchar в зависимости от типа БД (sqljs или postgres).
const enumColumnType: 'enum' | 'varchar' = process.env.DB_TYPE === 'sqljs' ? 'varchar' : 'enum';

@Entity({
  name: 'global_policy',
})
@Unique('global_policy__type_channel_region__uq', ['notificationType', 'channel', 'region'])
export class GlobalPolicyEntity extends BaseEntity {
  /** ID */
  @PrimaryGeneratedColumn()
  public id: number;

  /** Created */
  @CreateDateColumn()
  public created: Date;

  /** Updated */
  @UpdateDateColumn()
  public updated: Date;

  /** Notification type */
  @Column({
    type: enumColumnType,
    ...(enumColumnType === 'enum'
      ? {
        enum: NotificationTypeEnum,
        enumName: 'notification_type_enum',
        name: 'notification_type',
      }
      : {
        name: 'notification_type',
        length: 64,
      }),
  })
  public notificationType: NotificationTypeEnum;

  /** Channel */
  @Column({
    type: enumColumnType,
    ...(enumColumnType === 'enum'
      ? {
        enum: ChannelEnum,
        enumName: 'channel_enum',
      }
      : {
        length: 64,
      }),
  })
  public channel: ChannelEnum;

  /** Region */
  @Column({
    type: enumColumnType,
    ...(enumColumnType === 'enum'
      ? {
        enum: RegionEnum,
        enumName: 'region_enum',
      }
      : {
        length: 64,
      }),
  })
  public region: RegionEnum;

  /** Decision */
  @Column({
    type: enumColumnType,
    ...(enumColumnType === 'enum'
      ? {
        enum: PolicyDecisionEnum,
        enumName: 'policy_decision_enum',
      }
      : {
        length: 64,
      }),
  })
  public decision: PolicyDecisionEnum;
}
