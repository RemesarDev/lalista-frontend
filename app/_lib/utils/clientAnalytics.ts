import { ClientAnalyticsEventName } from '@/app/_types/analytics';
import { client } from '../hono-client';

interface TrackClientEventParams {
  eventName: ClientAnalyticsEventName;
  userId?: string | null;
  metadata?: Record<string, any>;
}

const SESSION_KEY = 'll_session';
const SESSION_TIMEOUT_MS = 30 * 60 * 1000; // 30 min de inactividad = visita nueva

// Respaldo en memoria por si localStorage no está disponible
let memorySession: { id: string; last: number } | null = null;

export function getSessionId(): string {
  const now = Date.now();
  let current: { id: string; last: number } | null = memorySession;

  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (raw) current = JSON.parse(raw);
  } catch {
    /* localStorage bloqueado: seguimos con memoria */
  }

  if (!current?.id || now - current.last > SESSION_TIMEOUT_MS) {
    current = { id: crypto.randomUUID(), last: now };
  } else {
    current = { id: current.id, last: now };
  }

  memorySession = current;
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(current));
  } catch {
    /* ignorar */
  }
  return current.id;
}

export async function trackEvent({ eventName, userId = null, metadata = {} }: TrackClientEventParams) {
  if (typeof window === 'undefined') return;

  try {
    await client.api.analytics.$post({
      json: { eventName, userId, sessionId: getSessionId(), metadata },
    });
  } catch (error) {
    console.error('Error al enviar analítica:', error);
  }
}