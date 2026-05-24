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

// Определяем тип столбца enum или varchar в зависимости от типа БД (sqljs или postgres).
const enumColumnType: 'enum' | 'varchar' = process.env.DB_TYPE === 'sqljs' ? 'varchar' : 'enum';

@Entity({
  name: 'default_preference',
})
@Unique('default_preference__type_channel__uq', ['notificationType', 'channel'])
export class DefaultPreferenceEntity extends BaseEntity {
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

  /** Enabled */
  @Column('boolean', {
    default: false,
  })
  public enabled: boolean;
}
