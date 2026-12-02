import { createAppRouter } from './lib/createAppRouter';
import { routeTree } from './routeTree.gen';

export const router = createAppRouter({ routeTree });

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
