import {
  createRouter,
  type AnyRoute,
  type RouterHistory,
} from '@tanstack/react-router';

type RouterOptions<TRouteTree extends AnyRoute> = Parameters<
  typeof createRouter<TRouteTree>
>[0];

// The router's one configuration. The router's own catch boundary is off, so a
// route's render error reaches AppErrorBoundary: the translated fallback and
// the report to Sentry (ADR 0014).
export function createAppRouter<TRouteTree extends AnyRoute>(options: {
  routeTree: TRouteTree;
  history?: RouterHistory;
}) {
  return createRouter({
    ...options,
    disableGlobalCatchBoundary: true,
  } as RouterOptions<TRouteTree>);
}
