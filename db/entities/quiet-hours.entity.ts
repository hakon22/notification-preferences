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
import { TimezoneEnumValues } from '@/types/preferences/enums/timezone.enum';
import type { TimezoneEnum } from '@/types/preferences/enums/timezone.enum';

// Определяем тип столбца time или varchar в зависимости от типа БД (sqljs или postgres).
const timeColumnType: 'time' | 'varchar' = process.env.DB_TYPE === 'sqljs' ? 'varchar' : 'time';
// Определяем тип столбца enum или varchar в зависимости от типа БД (sqljs или postgres).
const timezoneColumnType: 'enum' | 'varchar' = process.env.DB_TYPE === 'sqljs' ? 'varchar' : 'enum';

@Entity({
  name: 'quiet_hours',
})
@Unique('quiet_hours__user__uq', ['user'])
export class QuietHoursEntity extends BaseEntity {
  /** ID */
  @PrimaryGeneratedColumn()
  public id: number;

  /** Created */
  @CreateDateColumn()
  public created: Date;

  /** Updated */
  @UpdateDateColumn()
  public updated: Date;

  /** Timezone */
  @Column({
    type: timezoneColumnType,
    ...(timezoneColumnType === 'enum'
      ? {
        enum: TimezoneEnumValues,
        enumName: 'timezone_enum',
      }
      : {
        length: 64,
      }),
  })
  public timezone: TimezoneEnum;

  /** Start time */
  @Column({
    type: timeColumnType,
    name: 'start_time',
    ...(timeColumnType === 'varchar' ? { length: 5 } : {}),
  })
  public startTime: string;

  /** End time */
  @Column({
    type: timeColumnType,
    name: 'end_time',
    ...(timeColumnType === 'varchar' ? { length: 5 } : {}),
  })
  public endTime: string;

  /** Apply marketing */
  @Column('boolean', {
    name: 'apply_marketing',
    default: true,
  })
  public applyMarketing: boolean;

  /** Apply transactional */
  @Column('boolean', {
    name: 'apply_transactional',
    default: false,
  })
  public applyTransactional: boolean;

  /** Apply content */
  @Column('boolean', {
    name: 'apply_content',
    default: true,
  })
  public applyContent: boolean;

  /** User */
  @ManyToOne(() => UserEntity, {
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  })
  @Index('quiet_hours__user_id__idx')
  @JoinColumn({
    name: 'user_id',
    referencedColumnName: 'id',
    foreignKeyConstraintName: 'quiet_hours__user_id__fk',
  })
  public user: UserEntity;
}
