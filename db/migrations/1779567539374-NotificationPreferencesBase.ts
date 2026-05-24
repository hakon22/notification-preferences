import { MigrationInterface, QueryRunner } from 'typeorm';
import moment from 'moment-timezone';

import { resolveDatabaseSchema } from '@/db/helpers/resolve-database-schema.helper';

export class NotificationPreferencesBase1779567539374 implements MigrationInterface {
  public name = 'NotificationPreferencesBase1779567539374';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const schema = resolveDatabaseSchema();

    await queryRunner.query(`CREATE SCHEMA IF NOT EXISTS "${schema}"`);

    await queryRunner.query(`
      CREATE TYPE "${schema}"."notification_type_enum" AS ENUM(
        'MARKETING',
        'TRANSACTIONAL',
        'CONTENT'
      )
    `);
    await queryRunner.query(`
      CREATE TYPE "${schema}"."channel_enum" AS ENUM(
        'EMAIL',
        'SMS',
        'TELEGRAM',
        'MAX'
      )
    `);
    await queryRunner.query(`
      CREATE TYPE "${schema}"."region_enum" AS ENUM(
        'EU',
        'US',
        'UK',
        'APAC',
        'RU',
        'GLOBAL'
      )
    `);
    await queryRunner.query(`
      CREATE TYPE "${schema}"."policy_decision_enum" AS ENUM(
        'ALLOW',
        'DENY'
      )
    `);
    const timezoneEnumValues = moment
      .tz
      .names()
      .map((timezoneValue) => `'${timezoneValue.replace(/'/g, '\'\'')}'`)
      .join(',\n');

    await queryRunner.query(`
      CREATE TYPE "${schema}"."timezone_enum" AS ENUM(
        ${timezoneEnumValues}
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "${schema}"."user_account" (
        "id" SERIAL PRIMARY KEY,
        "created" TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT NOW(),
        "updated" TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT NOW(),
        "timezone" "${schema}"."timezone_enum" NOT NULL DEFAULT 'UTC'
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "${schema}"."default_preference" (
        "id" SERIAL PRIMARY KEY,
        "created" TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT NOW(),
        "updated" TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT NOW(),
        "notification_type" "${schema}"."notification_type_enum" NOT NULL,
        "channel" "${schema}"."channel_enum" NOT NULL,
        "enabled" BOOLEAN NOT NULL DEFAULT FALSE,
        CONSTRAINT "default_preference__type_channel__uq" UNIQUE ("notification_type", "channel")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "${schema}"."global_policy" (
        "id" SERIAL PRIMARY KEY,
        "created" TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT NOW(),
        "updated" TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT NOW(),
        "notification_type" "${schema}"."notification_type_enum" NOT NULL,
        "channel" "${schema}"."channel_enum" NOT NULL,
        "region" "${schema}"."region_enum" NOT NULL,
        "decision" "${schema}"."policy_decision_enum" NOT NULL,
        CONSTRAINT "global_policy__type_channel_region__uq" UNIQUE ("notification_type", "channel", "region")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "${schema}"."user_preference" (
        "id" SERIAL PRIMARY KEY,
        "created" TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT NOW(),
        "updated" TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT NOW(),
        "user_id" INTEGER NOT NULL,
        "notification_type" "${schema}"."notification_type_enum" NOT NULL,
        "channel" "${schema}"."channel_enum" NOT NULL,
        "enabled" BOOLEAN NOT NULL DEFAULT FALSE,
        CONSTRAINT "user_preference__user_type_channel__uq" UNIQUE ("user_id", "notification_type", "channel"),
        CONSTRAINT "user_preference__user_id__fk"
          FOREIGN KEY ("user_id")
          REFERENCES "${schema}"."user_account" ("id")
          ON DELETE CASCADE
          ON UPDATE CASCADE
      )
    `);
    await queryRunner.query(`
      CREATE INDEX "user_preference__user_id__idx"
      ON "${schema}"."user_preference" ("user_id")
    `);

    await queryRunner.query(`
      CREATE TABLE "${schema}"."quiet_hours" (
        "id" SERIAL PRIMARY KEY,
        "created" TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT NOW(),
        "updated" TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT NOW(),
        "user_id" INTEGER NOT NULL,
        "timezone" "${schema}"."timezone_enum" NOT NULL,
        "start_time" TIME WITHOUT TIME ZONE NOT NULL,
        "end_time" TIME WITHOUT TIME ZONE NOT NULL,
        "apply_marketing" BOOLEAN NOT NULL DEFAULT TRUE,
        "apply_transactional" BOOLEAN NOT NULL DEFAULT FALSE,
        "apply_content" BOOLEAN NOT NULL DEFAULT TRUE,
        CONSTRAINT "quiet_hours__user__uq" UNIQUE ("user_id"),
        CONSTRAINT "quiet_hours__user_id__fk"
          FOREIGN KEY ("user_id")
          REFERENCES "${schema}"."user_account" ("id")
          ON DELETE CASCADE
          ON UPDATE CASCADE
      )
    `);
    await queryRunner.query(`
      CREATE INDEX "quiet_hours__user_id__idx"
      ON "${schema}"."quiet_hours" ("user_id")
    `);

  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const schema = resolveDatabaseSchema();

    await queryRunner.query(`DROP INDEX "${schema}"."quiet_hours__user_id__idx"`);
    await queryRunner.query(`DROP INDEX "${schema}"."user_preference__user_id__idx"`);

    await queryRunner.query(`DROP TABLE "${schema}"."quiet_hours"`);
    await queryRunner.query(`DROP TABLE "${schema}"."user_preference"`);
    await queryRunner.query(`DROP TABLE "${schema}"."global_policy"`);
    await queryRunner.query(`DROP TABLE "${schema}"."default_preference"`);
    await queryRunner.query(`DROP TABLE "${schema}"."user_account"`);

    await queryRunner.query(`DROP TYPE "${schema}"."policy_decision_enum"`);
    await queryRunner.query(`DROP TYPE "${schema}"."timezone_enum"`);
    await queryRunner.query(`DROP TYPE "${schema}"."region_enum"`);
    await queryRunner.query(`DROP TYPE "${schema}"."channel_enum"`);
    await queryRunner.query(`DROP TYPE "${schema}"."notification_type_enum"`);
  }
}
