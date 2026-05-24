import { Container, Singleton } from 'typescript-ioc';
import type { Request, Response } from 'express';

import { BaseController } from '@/controllers/base.controller';
import { EvaluationService } from '@/services/evaluation/evaluation.service';
import { evaluateRequestSchema } from '@/types/preferences/schemas/evaluate-request.schema';
import type { EvaluateRequestInterface } from '@/types/preferences/interfaces/evaluate-request.interface';

@Singleton
export class EvaluationController extends BaseController {
  private readonly TAG = 'EvaluationController';

  private readonly evaluationService = Container.get(EvaluationService);

  /**
   * Обрабатывает проверку возможности отправки уведомления.
   * @param request - HTTP запрос.
   * @param response - HTTP ответ.
   * @returns HTTP ответ с решением allow/deny.
   */
  public evaluate = async (req: Request, res: Response): Promise<Response> => {
    try {
      const evaluateRequest = await evaluateRequestSchema.validate(req.body, this.validateOptions) as EvaluateRequestInterface;

      const evaluateResponse = await this.evaluationService.evaluate(evaluateRequest);

      return res.status(200).json(evaluateResponse);
    } catch (error) {
      const message = this.getErrorMessage(error, 'Failed to evaluate notification');
      this.loggerService.error(this.TAG, 'Evaluate request failed', error);
      return res.status(400).json({
        message,
      });
    }
  };

}
