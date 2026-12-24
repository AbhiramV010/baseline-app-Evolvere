// The only places a check-in can suggest. Gemini picks from these ids, and any other id is
// rejected. The Tools tab shows the same list.

export const ROUTES = [
  { id: 'wind-down', title: 'Wind-down', description: "Set tonight's bedtime and tick off three small things.", screen: '/wind-down' },
  { id: 'brain-dump', title: 'Brain dump', description: 'Sort worries into today, later or let go. Never saved.', screen: '/brain-dump' },
  { id: 'reach-out', title: 'Reach out', description: 'Start a text to someone you trust.', screen: '/reach-out' },
  { id: 'reset', title: 'Reset', description: 'Two minutes of slow breathing.', screen: '/reset' },
  { id: 'resources', title: 'Resources', description: 'People and places that can help.', screen: '/resources' },
] as const;

export type Route = (typeof ROUTES)[number];
export type RouteId = Route['id'];

export const routeById = (id: RouteId): Route => ROUTES.find((r) => r.id === id)!;
export const isRouteId = (id: unknown): id is RouteId => ROUTES.some((r) => r.id === id);
