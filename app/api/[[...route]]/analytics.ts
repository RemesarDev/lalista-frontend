import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { insertAnalyticsEvent } from '@/app/_lib/utils/analytics';
import { analyticsEventSchema } from '@/app/_lib/apiSchemas';
import { sanitizeAndValidateMetadata } from '@/app/_lib/utils/validacionMetadata';
import { auth } from '@/app/_lib/auth';
import { redactarMetadata } from '@/app/_lib/utils/redactarSecretos';
import { parseUserAgent } from '@/app/_lib/utils/userAgent';
import z from 'zod';

export const analyticsRouter = new Hono().post(
  '/analytics',
  zValidator('json', analyticsEventSchema, (result, c) => {
    if (!result.success) {
      return c.json(
        { error: 'Datos de analítica inválidos', details: z.treeifyError(result.error) },
        400
      );
    }
  }),
  async (c) => {
    try {
      // 1. Body ya validado y tipado por Zod
      const { eventName, metadata, sessionId } = c.req.valid('json');

      // 2. userId real desde la sesión activa (mitigación de IDOR / spoofing)
      const session = await auth.api.getSession({ headers: c.req.raw.headers });
      const verifiedUserId = session?.user?.id || null;

      // 3. Tamaño y estructura de metadata (defensa contra DoS)
      const metadataValidation = sanitizeAndValidateMetadata(metadata);
      if (!metadataValidation.valid) {
        return c.json({ error: metadataValidation.error }, 400);
      }

      // 4. Ubicación desde headers de Vercel
      const country = c.req.header('x-vercel-ip-country') || 'AR';
      const rawProvince = c.req.header('x-vercel-ip-country-region');
      const rawCity = c.req.header('x-vercel-ip-city');
      const province = rawProvince ? decodeURIComponent(rawProvince) : null;
      const city = rawCity ? decodeURIComponent(rawCity) : null;
      const fallbackRegion = city || province || country;

      // 5. Dispositivo y navegador desde el user-agent
      const { device_type, browser, os } = parseUserAgent(c.req.header('user-agent'));

      // 6. Insertar (redactarMetadata saca tokens de reset/verificación: hallazgo GK-02)
      await insertAnalyticsEvent({
        eventName,
        region: fallbackRegion,
        userId: verifiedUserId, // el ID verificado, no el del body
        sessionId: sessionId ?? null,
        deviceType: device_type,
        browser,
        os,
        metadata: {
          ...redactarMetadata(metadataValidation.sanitized),
          country,
          province,
          city,
        },
      });

      return c.json({ success: true }, 200);
    } catch (err) {
      console.error('Error procesando el evento analítico:', err);
      return c.json({ error: 'Error interno del servidor' }, 500);
    }
  }
);