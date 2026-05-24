import { Router } from 'express';
import { Container, Singleton } from 'typescript-ioc';

import { EvaluationController } from '@/controllers/evaluation.controller';
import { BaseRoute } from '@/routes/base.route';

@Singleton
export class EvaluationRoute extends BaseRoute {
  private readonly evaluationController = Container.get(EvaluationController);

  /**
   * Регистрирует роут evaluate.
   * @param router - Экземпляр express router.
   * @returns void.
   */
  public set = (router: Router): void => {
    router.post(this.routes.evaluate, this.evaluationController.evaluate);
  };
}
