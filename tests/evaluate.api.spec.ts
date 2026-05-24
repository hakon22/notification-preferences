import request from 'supertest';

import { createTestApplication, type TestApplicationContextInterface } from '@/tests/helpers/test.app';
import { ChannelEnum } from '@/types/preferences/enums/channel.enum';
import { NotificationTypeEnum } from '@/types/preferences/enums/notification-type.enum';
import { RegionEnum } from '@/types/preferences/enums/region.enum';

describe('Evaluate API', () => {
  let testApplicationContext: TestApplicationContextInterface;

  const createUser = async (): Promise<number> => {
    const createUserResponse = await request(testApplicationContext.app)
      .post('/users')
      .send({
        timezone: 'UTC',
      })
      .expect(201);

    return createUserResponse.body.id;
  };

  beforeAll(async () => {
    testApplicationContext = await createTestApplication();
  });

  beforeEach(async () => {
    await testApplicationContext.resetDatabase();
  });

  afterAll(async () => {
    await testApplicationContext.close();
  });

  it('denies by global policy', async () => {
    const userId = await createUser();

    await request(testApplicationContext.app)
      .post(`/users/${userId}/preferences`)
      .send({
        preferences: {
          [NotificationTypeEnum.MARKETING]: {
            [ChannelEnum.SMS]: { enabled: true },
          },
        },
      })
      .expect(200);

    const response = await request(testApplicationContext.app)
      .post('/evaluate')
      .send({
        userId,
        notificationType: NotificationTypeEnum.MARKETING,
        channel: ChannelEnum.SMS,
        region: RegionEnum.EU,
        datetime: '2026-05-21T21:30:00Z',
      });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      decision: 'deny',
      reason: 'blocked_by_global_policy',
    });
  });

  it('denies by quiet hours when type is configured', async () => {
    const userId = await createUser();

    await request(testApplicationContext.app)
      .post(`/users/${userId}/preferences`)
      .send({
        preferences: {
          [NotificationTypeEnum.MARKETING]: {
            [ChannelEnum.TELEGRAM]: { enabled: true },
          },
        },
        quietHours: {
          timezone: 'Europe/Berlin',
          startTime: '22:00',
          endTime: '08:00',
          appliesToTypes: [NotificationTypeEnum.MARKETING, NotificationTypeEnum.CONTENT],
        },
      })
      .expect(200);

    const response = await request(testApplicationContext.app)
      .post('/evaluate')
      .send({
        userId,
        notificationType: NotificationTypeEnum.MARKETING,
        channel: ChannelEnum.TELEGRAM,
        region: RegionEnum.GLOBAL,
        datetime: '2026-05-21T21:30:00Z',
      });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      decision: 'deny',
      reason: 'blocked_by_quiet_hours',
    });
  });
});
