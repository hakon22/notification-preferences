import type { SparsePreferencesInterface } from '@/types/preferences/interfaces/grouped-preferences.interface';
import type { QuietHoursCommandInterface } from '@/types/preferences/interfaces/quiet-hours-command.interface';

export interface UpdatePreferencesRequestInterface {
  /** Sparse grouped preferences patch (shape matches GET groupBy) */
  preferences?: SparsePreferencesInterface;
  /** Quiet hours; `null` removes existing quiet hours */
  quietHours?: QuietHoursCommandInterface | null;
}
