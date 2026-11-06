// app/api/_middlewares/registrarOperacion.ts
// =============================================================================
// Registro de operaciones del usuario (metricas de actividad)
// =============================================================================
// Los endpoints que crean, modifican o eliminan datos llaman a esta funcion
// DESPUES de que la operacion salio bien. Asi "operaciones realizadas" y
// "registros creados / modificados / eliminados" cuentan solo lo que de verdad
// se guardo en la base, no clics que despues fallaron.
//
// El evento 'operation' lo genera solo el servidor: el endpoint publico
// /api/analytics no lo acepta (ver analyticsEventSchema), asi nadie puede
// inventar operaciones desde el navegador.
//
// El session_id llega en el header x-session-id, que agrega el interceptor de
// fetch de AnalyticsTracker. Si falta o no es un UUID se guarda null.
//
// Nunca corta la operacion del usuario: si algo falla aca, solo se loguea.
// =============================================================================

import type { Context } from 'hono';
import type { EntornoAutenticado } from './requireAuth';
import { insertAnalyticsEvent } from '@/app/_lib/utils/analytics';
import { parseUserAgent } from '@/app/_lib/utils/userAgent';

// Taxonomia cerrada: un typo ('creat', 'listas') es error de TypeScript y no
// un valor suelto que fragmenta los graficos del panel.
export type AccionOperacion = 'create' | 'update' | 'delete';
export type EntidadOperacion = 'lista' | 'miembro_lista' | 'direccion' | 'cuenta';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function decodificarHeader(valor?: string): string | null {
  if (!valor) return null;
  try {
    return decodeURIComponent(valor);
  } catch {
    return valor;
  }
}

export async function registrarOperacion(
  c: Context<EntornoAutenticado>,
  action: AccionOperacion,
  entity: EntidadOperacion,
  detalle: Record<string, unknown> = {},
) {
  try {
    const sid = c.req.header('x-session-id');
    const { device_type, browser, os } = parseUserAgent(c.req.header('user-agent'));

    // Misma ubicacion que guarda el endpoint /analytics, para filtrar igual en el panel.
    const country = c.req.header('x-vercel-ip-country') || 'AR';
    const province = decodificarHeader(c.req.header('x-vercel-ip-country-region'));
    const city = decodificarHeader(c.req.header('x-vercel-ip-city'));

    await insertAnalyticsEvent({
      eventName: 'operation',
      region: city || province || country,
      userId: c.get('sesion').user.id,
      sessionId: sid && UUID.test(sid) ? sid : null,
      deviceType: device_type,
      browser,
      os,
      metadata: { action, entity, ...detalle, country, province, city },
    });
  } catch (err) {
    console.error('[OPERACION] No se pudo registrar la operacion:', { action, entity, err });
  }
}
