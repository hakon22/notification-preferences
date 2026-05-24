import { Container } from 'typescript-ioc';

import { EvaluationService } from '@/services/evaluation/evaluation.service';

describe('Quiet hours utility', () => {
  it('handles time window crossing midnight', () => {
    const evaluationService = Container.get(EvaluationService);

    const insideWindow = evaluationService.isInQuietHours(
      '2026-05-21T21:30:00Z',
      'Europe/Berlin',
      '22:00',
      '08:00',
    );
    const outsideWindow = evaluationService.isInQuietHours(
      '2026-05-22T10:00:00Z',
      'Europe/Berlin',
      '22:00',
      '08:00',
    );

    expect(insideWindow).toBe(true);
    expect(outsideWindow).toBe(false);
  });
});
