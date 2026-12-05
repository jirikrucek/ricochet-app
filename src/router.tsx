import { createRouter } from '@tanstack/react-router';
import { appRouterOptions } from './lib/routerOptions';
import { routeTree } from './routeTree.gen';

export const router = createRouter({ routeTree, ...appRouterOptions });

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
