// app/_components/global/AnalyticsTracker.tsx
'use client';

import { useEffect, useRef } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { analytics } from '@/app/_lib/services/analyticsService';
import { useListaStore } from '@/app/_store/store';
import { limpiarRutaParaAnalitica } from '@/app/_lib/utils/redactarSecretos';
import { getSessionId } from '@/app/_lib/utils/clientAnalytics';

// Agrega el header x-session-id a los pedidos a nuestra propia API, para que el
// servidor asocie las operaciones a la visita (ver registrarOperacion). A otros
// dominios no se manda: no les corresponde y un header propio dispararia CORS.
function conSessionId(args: Parameters<typeof fetch>): Parameters<typeof fetch> {
    const [input, init] = args;
    try {
        const destino = new URL(
            input instanceof Request ? input.url : input.toString(),
            window.location.origin,
        );
        if (destino.origin !== window.location.origin || !destino.pathname.startsWith('/api/')) {
            return args;
        }

        const headers = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined));
        headers.set('x-session-id', getSessionId());
        return [input, { ...init, headers }];
    } catch {
        return args;
    }
}

export function AnalyticsTracker() {
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const user = useListaStore((state) => state.user);
    const loadingAuth = useListaStore((state) => (state as any).loadingAuth);

    const lastTrackedPath = useRef<string | null>(null);

    // 1. Rastreo de visitas a páginas (Page Views)
    useEffect(() => {
        if (loadingAuth) return;
        if (!pathname) return;

        const queryStr = searchParams?.toString();
        const fullPath = queryStr ? `${pathname}?${queryStr}` : pathname;

        if (lastTrackedPath.current === fullPath) return;
        lastTrackedPath.current = fullPath;

        // Nunca mandar el query string crudo: /restablecer-contrasena trae el
        // token de reset en ?token= (hallazgo GK-02).
        analytics.pageView(limpiarRutaParaAnalitica(fullPath), user?.id).catch(console.error);
    }, [pathname, searchParams, user?.id, loadingAuth]);

    // 2. Automatización global de errores (Fetch & Promesas)
    useEffect(() => {
        if (typeof window === 'undefined') return;

        // --- INTERCEPTOR GLOBAL DE FETCH ---
        const originalFetch = window.fetch;
        window.fetch = async (...args) => {
            const url = args[0]?.toString() || '';
            
            // Evitamos bucles infinitos no reportando las llamadas al propio endpoint de analíticas
            if (url.includes('/api/analytics')) {
                return originalFetch(...args);
            }

            args = conSessionId(args);

            try {
                const response = await originalFetch(...args);

                // Solo registramos fallas reales del servidor (5xx) y el rate limit (429).
                // Los 4xx esperados (401 sin sesion, 404, validaciones) son ruido y
                // llenarian la tabla de analiticas (limite de 500 MB del plan gratuito).
                if (!response.ok && (response.status >= 500 || response.status === 429)) {
                    analytics.errorOccurred(
                        'HTTP_ERROR',
                        `Error ${response.status} (${response.statusText}) en ${url}`,
                        window.location.pathname,
                        user?.id
                    ).catch(() => {});
                }

                return response;
            } catch (error) {
                // Si hay un fallo de red o conexión total (TypeError: Failed to fetch)
                analytics.errorOccurred(
                    'NETWORK_ERROR',
                    error instanceof Error ? error.message : String(error),
                    window.location.pathname,
                    user?.id
                ).catch(() => {});
                
                throw error;
            }
        };

        // --- ERRORES DE JAVASCRIPT Y PROMESAS NO CAPTURADAS ---
        const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
            const reason = event.reason;
            const message = reason instanceof Error ? reason.message : String(reason);

            analytics.errorOccurred('UNHANDLED_PROMISE', message, window.location.pathname, user?.id).catch(() => {});
        };

        const handleError = (event: ErrorEvent) => {
            analytics.errorOccurred('GLOBAL_JS_ERROR', event.message || 'Error desconocido', window.location.pathname, user?.id).catch(() => {});
        };

        window.addEventListener('unhandledrejection', handleUnhandledRejection);
        window.addEventListener('error', handleError);

        // Cleanup al desmontar
        return () => {
            window.fetch = originalFetch; // Restauramos el fetch original
            window.removeEventListener('unhandledrejection', handleUnhandledRejection);
            window.removeEventListener('error', handleError);
        };
    }, [user?.id]);

    return null;
}