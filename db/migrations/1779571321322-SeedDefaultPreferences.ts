import { MigrationInterface, QueryRunner } from 'typeorm';

import { resolveDatabaseSchema } from '@/db/helpers/resolve-database-schema.helper';

export class SeedDefaultPreferences1779571321322 implements MigrationInterface {
  public name = 'SeedDefaultPreferences1779571321322';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const schema = resolveDatabaseSchema();

    await queryRunner.query(`
      INSERT INTO "${schema}"."default_preference" ("notification_type", "channel", "enabled")
      VALUES
        ('TRANSACTIONAL', 'EMAIL', TRUE),
        ('MARKETING', 'EMAIL', FALSE),
        ('CONTENT', 'EMAIL', TRUE),
        ('TRANSACTIONAL', 'SMS', TRUE),
        ('MARKETING', 'SMS', FALSE),
        ('CONTENT', 'SMS', FALSE),
        ('TRANSACTIONAL', 'TELEGRAM', TRUE),
        ('MARKETING', 'TELEGRAM', FALSE),
        ('CONTENT', 'TELEGRAM', TRUE),
        ('TRANSACTIONAL', 'MAX', TRUE),
        ('MARKETING', 'MAX', FALSE),
        ('CONTENT', 'MAX', TRUE)
      ON CONFLICT ("notification_type", "channel") DO NOTHING
    `);

    await queryRunner.query(`
      INSERT INTO "${schema}"."global_policy" ("notification_type", "channel", "region", "decision")
      VALUES ('MARKETING', 'SMS', 'EU', 'DENY')
      ON CONFLICT ("notification_type", "channel", "region") DO NOTHING
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const schema = resolveDatabaseSchema();

    await queryRunner.query(`
      DELETE FROM "${schema}"."global_policy"
      WHERE "notification_type" = 'MARKETING'
        AND "channel" = 'SMS'
        AND "region" = 'EU'
        AND "decision" = 'DENY'
    `);
    await queryRunner.query(`
      DELETE FROM "${schema}"."default_preference"
      WHERE ("notification_type", "channel") IN (
        ('TRANSACTIONAL', 'EMAIL'),
        ('MARKETING', 'EMAIL'),
        ('CONTENT', 'EMAIL'),
        ('TRANSACTIONAL', 'SMS'),
        ('MARKETING', 'SMS'),
        ('CONTENT', 'SMS'),
        ('TRANSACTIONAL', 'TELEGRAM'),
        ('MARKETING', 'TELEGRAM'),
        ('CONTENT', 'TELEGRAM'),
        ('TRANSACTIONAL', 'MAX'),
        ('MARKETING', 'MAX'),
        ('CONTENT', 'MAX')
      )
    `);
  }
}
