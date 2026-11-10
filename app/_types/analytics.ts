export const ANALYTICS_EVENT_NAMES = [
  'page_view',
  'user_signup',
  'user_login',
  'user_deleted',
  'product_searched',
  'prices_compared',
  'lista_sharing',
  'app_error',
  'api_error',
  'rate_limit_exceeded',
  'session_end',   // lo usamos en el paso 3
  'operation',     // lo usamos en el paso 4
] as const;

export type AnalyticsEventName = (typeof ANALYTICS_EVENT_NAMES)[number];

// Eventos que genera solo el servidor (registrarOperacion). El endpoint publico
// /api/analytics no los acepta, asi nadie puede inventarlos desde el navegador.
export const SERVER_ONLY_EVENT_NAMES = ['operation'] as const;
export type ServerOnlyEventName = (typeof SERVER_ONLY_EVENT_NAMES)[number];
export type ClientAnalyticsEventName = Exclude<AnalyticsEventName, ServerOnlyEventName>;