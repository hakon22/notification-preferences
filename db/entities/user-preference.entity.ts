import {
  BaseEntity,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';

import { UserEntity } from '@/db/entities/user.entity';
import { ChannelEnum } from '@/types/preferences/enums/channel.enum';
import { NotificationTypeEnum } from '@/types/preferences/enums/notification-type.enum';

// Определяем тип столбца enum или varchar в зависимости от типа БД (sqljs или postgres).
const enumColumnType: 'enum' | 'varchar' = process.env.DB_TYPE === 'sqljs' ? 'varchar' : 'enum';

@Entity({
  name: 'user_preference',
})
@Unique('user_preference__user_type_channel__uq', ['user', 'notificationType', 'channel'])
export class UserPreferenceEntity extends BaseEntity {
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

  /** User */
  @ManyToOne(() => UserEntity, {
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  })
  @Index('user_preference__user_id__idx')
  @JoinColumn({
    name: 'user_id',
    referencedColumnName: 'id',
    foreignKeyConstraintName: 'user_preference__user_id__fk',
  })
  public user: UserEntity;
}
