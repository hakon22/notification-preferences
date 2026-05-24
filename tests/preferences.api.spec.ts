import request from 'supertest';

import { createTestApplication, type TestApplicationContextInterface } from '@/tests/helpers/test.app';
import { ChannelEnum } from '@/types/preferences/enums/channel.enum';
import { NotificationTypeEnum } from '@/types/preferences/enums/notification-type.enum';
import { PreferencesGroupByEnum } from '@/types/preferences/enums/preferences-group-by.enum';

describe('Preferences API', () => {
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

  it('returns default preferences grouped by notification type', async () => {
    const userId = await createUser();
    const response = await request(testApplicationContext.app).get(`/users/${userId}/preferences`);

    expect(response.status).toBe(200);
    expect(response.body.groupBy).toBe(PreferencesGroupByEnum.NOTIFICATION_TYPE);
    expect(response.body.preferences[NotificationTypeEnum.TRANSACTIONAL][ChannelEnum.EMAIL]).toEqual({ enabled: true });
    expect(response.body.preferences[NotificationTypeEnum.MARKETING][ChannelEnum.EMAIL]).toEqual({ enabled: false });
  });

  it('returns preferences grouped by channel when groupBy=channel', async () => {
    const userId = await createUser();
    const response = await request(testApplicationContext.app)
      .get(`/users/${userId}/preferences`)
      .query({ groupBy: PreferencesGroupByEnum.CHANNEL });

    expect(response.status).toBe(200);
    expect(response.body.groupBy).toBe(PreferencesGroupByEnum.CHANNEL);
    expect(response.body.preferences[ChannelEnum.EMAIL][NotificationTypeEnum.TRANSACTIONAL]).toEqual({ enabled: true });
    expect(response.body.preferences[ChannelEnum.EMAIL][NotificationTypeEnum.MARKETING]).toEqual({ enabled: false });
  });

  it('updates user preferences and keeps other defaults', async () => {
    const userId = await createUser();

    await request(testApplicationContext.app)
      .post(`/users/${userId}/preferences`)
      .send({
        preferences: {
          [NotificationTypeEnum.MARKETING]: {
            [ChannelEnum.EMAIL]: { enabled: true },
          },
        },
      })
      .expect(200);

    const response = await request(testApplicationContext.app).get(`/users/${userId}/preferences`);

    expect(response.body.preferences[NotificationTypeEnum.MARKETING][ChannelEnum.EMAIL].enabled).toBe(true);
    expect(response.body.preferences[NotificationTypeEnum.TRANSACTIONAL][ChannelEnum.EMAIL].enabled).toBe(true);
  });

  it('patches preferences grouped by channel when groupBy=channel', async () => {
    const userId = await createUser();

    const response = await request(testApplicationContext.app)
      .post(`/users/${userId}/preferences`)
      .query({ groupBy: PreferencesGroupByEnum.CHANNEL })
      .send({
        preferences: {
          [ChannelEnum.EMAIL]: {
            [NotificationTypeEnum.MARKETING]: { enabled: true },
          },
        },
      })
      .expect(200);

    expect(response.body.groupBy).toBe(PreferencesGroupByEnum.CHANNEL);
    expect(response.body.preferences[ChannelEnum.EMAIL][NotificationTypeEnum.MARKETING].enabled).toBe(true);
    expect(response.body.preferences[ChannelEnum.EMAIL][NotificationTypeEnum.TRANSACTIONAL].enabled).toBe(true);
  });

  it('removes quiet hours when quietHours is null', async () => {
    const userId = await createUser();

    await request(testApplicationContext.app)
      .post(`/users/${userId}/preferences`)
      .send({
        quietHours: {
          timezone: 'Europe/Berlin',
          startTime: '22:00',
          endTime: '08:00',
          appliesToTypes: [NotificationTypeEnum.MARKETING],
        },
      })
      .expect(200);

    const response = await request(testApplicationContext.app)
      .post(`/users/${userId}/preferences`)
      .send({
        quietHours: null,
      })
      .expect(200);

    expect(response.body.quietHours).toBeNull();
  });

  it('keeps quiet hours unchanged when field is omitted', async () => {
    const userId = await createUser();

    await request(testApplicationContext.app)
      .post(`/users/${userId}/preferences`)
      .send({
        quietHours: {
          timezone: 'Europe/Berlin',
          startTime: '22:00',
          endTime: '08:00',
          appliesToTypes: [NotificationTypeEnum.MARKETING],
        },
      })
      .expect(200);

    const response = await request(testApplicationContext.app)
      .post(`/users/${userId}/preferences`)
      .send({
        preferences: {
          [NotificationTypeEnum.MARKETING]: {
            [ChannelEnum.EMAIL]: { enabled: false },
          },
        },
      })
      .expect(200);

    expect(response.body.preferences[NotificationTypeEnum.MARKETING][ChannelEnum.EMAIL].enabled).toBe(false);
    expect(response.body.quietHours).toEqual({
      timezone: 'Europe/Berlin',
      startTime: '22:00',
      endTime: '08:00',
      appliesToTypes: [NotificationTypeEnum.MARKETING],
    });
  });

  it('keeps idempotent state when same preference command is repeated', async () => {
    const userId = await createUser();

    const preferencePatch = {
      preferences: {
        [NotificationTypeEnum.MARKETING]: {
          [ChannelEnum.EMAIL]: { enabled: false },
        },
      },
    };

    const firstResponse = await request(testApplicationContext.app)
      .post(`/users/${userId}/preferences`)
      .send(preferencePatch)
      .expect(200);

    const secondResponse = await request(testApplicationContext.app)
      .post(`/users/${userId}/preferences`)
      .send(preferencePatch)
      .expect(200);

    expect(secondResponse.body).toEqual(firstResponse.body);
    expect(secondResponse.body.preferences[NotificationTypeEnum.MARKETING][ChannelEnum.EMAIL]).toEqual({ enabled: false });
  });
});
