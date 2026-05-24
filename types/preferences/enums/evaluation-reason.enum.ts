export enum EvaluationReasonEnum {
  /** Allowed */
  ALLOWED = 'allowed',
  /** Blocked by global policy */
  BLOCKED_BY_GLOBAL_POLICY = 'blocked_by_global_policy',
  /** Blocked by user preference */
  BLOCKED_BY_USER_PREFERENCE = 'blocked_by_user_preference',
  /** Blocked by quiet hours */
  BLOCKED_BY_QUIET_HOURS = 'blocked_by_quiet_hours',
}
