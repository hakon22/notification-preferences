import { Singleton } from 'typescript-ioc';

import { routes } from '@/routes/index';

@Singleton
export abstract class BaseRoute {
  protected readonly routes = routes;
}
