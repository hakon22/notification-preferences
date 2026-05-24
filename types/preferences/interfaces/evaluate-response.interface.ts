import type { EvaluationDecisionEnum } from '@/types/preferences/enums/evaluation-decision.enum';
import type { EvaluationReasonEnum } from '@/types/preferences/enums/evaluation-reason.enum';

export interface EvaluateResponseInterface {
  /** Decision */
  decision: EvaluationDecisionEnum;
  /** Reason */
  reason: EvaluationReasonEnum;
}
