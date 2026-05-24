import {
  BaseEntity,
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import { TimezoneEnumValues } from '@/types/preferences/enums/timezone.enum';
import type { TimezoneEnum } from '@/types/preferences/enums/timezone.enum';

// Определяем тип столбца enum или varchar в зависимости от типа БД (sqljs или postgres).
const timezoneColumnType: 'enum' | 'varchar' = process.env.DB_TYPE === 'sqljs' ? 'varchar' : 'enum';

@Entity({
  name: 'user_account',
})
export class UserEntity extends BaseEntity {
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
    default: 'UTC',
  })
  public timezone: TimezoneEnum;
}
