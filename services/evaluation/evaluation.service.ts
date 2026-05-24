import { isNil } from 'lodash-es';
import moment from 'moment-timezone';
import { Container, Singleton } from 'typescript-ioc';

import { GlobalPolicyEntity } from '@/db/entities/global-policy.entity';
import { BaseService } from '@/services/app/base.service';
import { PreferencesService } from '@/services/preferences/preferences.service';
import { EvaluationDecisionEnum } from '@/types/preferences/enums/evaluation-decision.enum';
import { EvaluationReasonEnum } from '@/types/preferences/enums/evaluation-reason.enum';
import { NotificationTypeEnum } from '@/types/preferences/enums/notification-type.enum';
import { PolicyDecisionEnum } from '@/types/preferences/enums/policy-decision.enum';
import type { EvaluateRequestInterface } from '@/types/preferences/interfaces/evaluate-request.interface';
import type { EvaluateResponseInterface } from '@/types/preferences/interfaces/evaluate-response.interface';
import type { TimezoneEnum } from '@/types/preferences/enums/timezone.enum';

@Singleton
export class EvaluationService extends BaseService {
  private readonly TAG = 'EvaluationService';

  private readonly preferencesService = Container.get(PreferencesService);

  /**
   * Принимает решение о возможности отправки уведомления.
   * @param evaluateRequest - Параметры проверки отправки.
   * @returns Решение allow/deny и краткая причина.
   */
  public evaluate = async (evaluateRequest: EvaluateRequestInterface): Promise<EvaluateResponseInterface> => {
    const { userId, notificationType, channel, region, datetime } = evaluateRequest;

    const manager = this.databaseService.getManager();
    const globalPolicyRepository = manager.getRepository(GlobalPolicyEntity);

    const [globalPolicyEntity, isEnabled, quietHoursEntity] = await Promise.all([
      globalPolicyRepository.findOne({
        where: {
          notificationType,
          channel,
          region,
        },
      }),
      this.preferencesService.getEffectiveEnabled(userId, notificationType, channel),
      this.preferencesService.getQuietHours(userId),
    ]);

    if (!isNil(globalPolicyEntity) && globalPolicyEntity.decision === PolicyDecisionEnum.DENY) {
      const deniedByGlobalPolicy = {
        decision: EvaluationDecisionEnum.DENY,
        reason: EvaluationReasonEnum.BLOCKED_BY_GLOBAL_POLICY,
      };
      this.loggerService.info(this.TAG, 'Evaluation decision calculated', {
        ...evaluateRequest,
        ...deniedByGlobalPolicy,
      });
      return deniedByGlobalPolicy;
    }

    if (!isEnabled) {
      const deniedByPreference = {
        decision: EvaluationDecisionEnum.DENY,
        reason: EvaluationReasonEnum.BLOCKED_BY_USER_PREFERENCE,
      };
      this.loggerService.info(this.TAG, 'Evaluation decision calculated', {
        ...evaluateRequest,
        ...deniedByPreference,
      });
      return deniedByPreference;
    }

    if (!isNil(quietHoursEntity) && this.isQuietHoursApplicable(notificationType, quietHoursEntity) && this.isInQuietHours(datetime, quietHoursEntity.timezone, quietHoursEntity.startTime, quietHoursEntity.endTime)) {
      const deniedByQuietHours = {
        decision: EvaluationDecisionEnum.DENY,
        reason: EvaluationReasonEnum.BLOCKED_BY_QUIET_HOURS,
      };
      this.loggerService.info(this.TAG, 'Evaluation decision calculated', {
        ...evaluateRequest,
        ...deniedByQuietHours,
      });
      return deniedByQuietHours;
    }

    const allowedDecision = {
      decision: EvaluationDecisionEnum.ALLOW,
      reason: EvaluationReasonEnum.ALLOWED,
    };
    this.loggerService.info(this.TAG, 'Evaluation decision calculated', {
      ...evaluateRequest,
      ...allowedDecision,
    });
    return allowedDecision;
  };

  /**
   * Проверяет применимость quiet hours к типу уведомления.
   * @param notificationType - Тип уведомления.
   * @param quietHoursEntity - Настройка quiet hours.
   * @returns true, если quiet hours применимы.
   */
  private isQuietHoursApplicable = (
    notificationType: NotificationTypeEnum,
    quietHoursEntity: {
      applyMarketing: boolean;
      applyTransactional: boolean;
      applyContent: boolean;
    },
  ): boolean => {
    switch (notificationType) {
    case NotificationTypeEnum.MARKETING:
      return quietHoursEntity.applyMarketing;
    case NotificationTypeEnum.TRANSACTIONAL:
      return quietHoursEntity.applyTransactional;
    case NotificationTypeEnum.CONTENT:
      return quietHoursEntity.applyContent;
    default:
      return false;
    }
  };

  /**
   * Проверяет, что timestamp попадает в quiet hours в указанной таймзоне.
   * @param datetimeValue - ISO datetime в UTC.
   * @param timezone - Timezone пользователя.
   * @param startTime - Начало quiet hours в формате HH:mm.
   * @param endTime - Конец quiet hours в формате HH:mm.
   * @returns true, если datetime попал в quiet hours.
   */
  public isInQuietHours = (
    datetimeValue: string,
    timezone: TimezoneEnum,
    startTime: string,
    endTime: string,
  ): boolean => {
    const localMoment = moment(datetimeValue).tz(timezone);
    const localTimeValue = localMoment.format('HH:mm');
    const quietHoursStart = startTime.slice(0, 5);
    const quietHoursEnd = endTime.slice(0, 5);

    if (quietHoursStart === quietHoursEnd) {
      return true;
    }

    if (quietHoursStart < quietHoursEnd) {
      return localTimeValue >= quietHoursStart && localTimeValue < quietHoursEnd;
    }

    return localTimeValue >= quietHoursStart || localTimeValue < quietHoursEnd;
  };
}
