import 'reflect-metadata';

import express from 'express';
import { Container } from 'typescript-ioc';

import { ApplicationService } from '@/app';
import { DefaultPreferenceEntity } from '@/db/entities/default-preference.entity';
import { DatabaseService } from '@/db/database.service';
import { GlobalPolicyEntity } from '@/db/entities/global-policy.entity';
import { ChannelEnum } from '@/types/preferences/enums/channel.enum';
import { NotificationTypeEnum } from '@/types/preferences/enums/notification-type.enum';
import { PolicyDecisionEnum } from '@/types/preferences/enums/policy-decision.enum';
import { RegionEnum } from '@/types/preferences/enums/region.enum';

export interface TestApplicationContextInterface {
  app: express.Express;
  resetDatabase: () => Promise<void>;
  close: () => Promise<void>;
}

/**
 * Создаёт тестовый экземпляр приложения на sqljs.
 * @returns Контекст приложения для интеграционных тестов.
 */
export const createTestApplication = async (): Promise<TestApplicationContextInterface> => {
  const databaseService = Container.get(DatabaseService);
  const applicationService = Container.get(ApplicationService);
  await applicationService.initInfrastructure();
  const app = applicationService.create();
  await seedDefaults(databaseService);

  /**
   * Очищает таблицы тестовой БД между тестами.
   * @returns Promise завершения очистки.
   */
  const resetDatabase = async (): Promise<void> => {
    const dataSource = databaseService.getDataSource();
    const orderedEntityMetadata = [...dataSource.entityMetadatas].reverse();

    for (const entityMetadata of orderedEntityMetadata) {
      const repository = dataSource.getRepository(entityMetadata.target);
      await repository.clear();
    }
    await seedDefaults(databaseService);
  };

  /**
   * Закрывает тестовый источник данных.
   * @returns Promise завершения операции.
   */
  const close = async (): Promise<void> => {
    await databaseService.destroy();
  };

  return {
    app,
    resetDatabase,
    close,
  };
};

/**
 * Создаёт дефолтные данные для тестов без runtime bootstrap-сервиса.
 * @param databaseService - Сервис БД.
 * @returns Promise завершения операции.
 */
const seedDefaults = async (databaseService: DatabaseService): Promise<void> => {
  const dataSource = databaseService.getDataSource();
  const defaultPreferenceRepository = dataSource.getRepository(DefaultPreferenceEntity);
  const globalPolicyRepository = dataSource.getRepository(GlobalPolicyEntity);

  await defaultPreferenceRepository.save(defaultPreferenceRepository.create([
    { notificationType: NotificationTypeEnum.TRANSACTIONAL, channel: ChannelEnum.EMAIL, enabled: true },
    { notificationType: NotificationTypeEnum.MARKETING, channel: ChannelEnum.EMAIL, enabled: false },
    { notificationType: NotificationTypeEnum.CONTENT, channel: ChannelEnum.EMAIL, enabled: true },
    { notificationType: NotificationTypeEnum.TRANSACTIONAL, channel: ChannelEnum.SMS, enabled: true },
    { notificationType: NotificationTypeEnum.MARKETING, channel: ChannelEnum.SMS, enabled: false },
    { notificationType: NotificationTypeEnum.CONTENT, channel: ChannelEnum.SMS, enabled: false },
    { notificationType: NotificationTypeEnum.TRANSACTIONAL, channel: ChannelEnum.TELEGRAM, enabled: true },
    { notificationType: NotificationTypeEnum.MARKETING, channel: ChannelEnum.TELEGRAM, enabled: false },
    { notificationType: NotificationTypeEnum.CONTENT, channel: ChannelEnum.TELEGRAM, enabled: true },
    { notificationType: NotificationTypeEnum.TRANSACTIONAL, channel: ChannelEnum.MAX, enabled: true },
    { notificationType: NotificationTypeEnum.MARKETING, channel: ChannelEnum.MAX, enabled: false },
    { notificationType: NotificationTypeEnum.CONTENT, channel: ChannelEnum.MAX, enabled: true },
  ]));

  await globalPolicyRepository.save(globalPolicyRepository.create([
    {
      notificationType: NotificationTypeEnum.MARKETING,
      channel: ChannelEnum.SMS,
      region: RegionEnum.EU,
      decision: PolicyDecisionEnum.DENY,
    },
  ]));
};
