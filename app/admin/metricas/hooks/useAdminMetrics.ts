'use client';

import { useState, useEffect, useCallback } from 'react';

export interface MetricsFiltersState {
  startDate: string;
  endDate: string;
  region: string;
  search: string;
}

export function useAdminMetrics(filters: MetricsFiltersState) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Métricas agregadas de Acceso y Actividad
  const [totalVisits, setTotalVisits] = useState(0);
  const [uniqueSessionsCount, setUniqueSessionsCount] = useState(0);
  const [topUrls, setTopUrls] = useState<{ path: string; count: number }[]>([]);
  const [deviceStats, setDeviceStats] = useState<Record<string, number>>({});
  const [browserStats, setBrowserStats] = useState<Record<string, number>>({});
  const [osStats, setOsStats] = useState<Record<string, number>>({});
  const [hourlyAccess, setHourlyAccess] = useState<{ hour: number; count: number }[]>([]);

  const [loginsCount, setLoginsCount] = useState(0);
  const [avgSessionDurationSec, setAvgSessionDurationSec] = useState(0);
  const [totalOperations, setTotalOperations] = useState(0);
  const [exitPages, setExitPages] = useState<{ path: string; count: number }[]>([]);
  const [rawEvents, setRawEvents] = useState<any[]>([]);

  const fetchMetrics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        limit: '100',
        ...(filters.startDate && { startDate: filters.startDate }),
        ...(filters.endDate && { endDate: filters.endDate }),
        ...(filters.region && { search: filters.region, field: 'region' }),
      });

      const res = await fetch(`/api/admin/metrics?${params.toString()}`);
      const json = await res.json();

      if (!json.success) {
        throw new Error(json.error || 'Error al obtener métricas');
      }

      const events: any[] = json.data || [];
      setRawEvents(events);

      // --- 1. MÉTRICAS DE ACCESO ---
      const pageViews = events.filter((e) => e.event_name === 'page_view');
      setTotalVisits(pageViews.length);

      // URLs más visitadas
      const urlCounts: Record<string, number> = {};
      pageViews.forEach((e) => {
        const path = e.metadata?.path || '/';
        urlCounts[path] = (urlCounts[path] || 0) + 1;
      });
      const sortedUrls = Object.entries(urlCounts)
        .map(([path, count]) => ({ path, count }))
        .sort((a, b) => b.count - a.count);
      setTopUrls(sortedUrls);

      // Dispositivos, Navegadores y Sistemas Operativos
      const devices: Record<string, number> = {};
      const browsers: Record<string, number> = {};
      const oses: Record<string, number> = {};

      events.forEach((e) => {
        if (e.device_type) devices[e.device_type] = (devices[e.device_type] || 0) + 1;
        if (e.browser) browsers[e.browser] = (browsers[e.browser] || 0) + 1;
        if (e.os) oses[e.os] = (oses[e.os] || 0) + 1;
      });

      setDeviceStats(devices);
      setBrowserStats(browsers);
      setOsStats(oses);

    // Horario de acceso (Agrupado por hora 0-23)
      const hoursMap: Record<number, number> = {};
      for (let i = 0; i < 24; i++) {
        hoursMap[i] = 0;
      }

      events.forEach((e) => {
        const date = new Date(e.created_at);
        const hour = date.getHours(); // Convertido a hora local
        hoursMap[hour] = (hoursMap[hour] || 0) + 1;
      });

      setHourlyAccess(Object.entries(hoursMap).map(([hour, count]) => ({ hour: Number(hour), count })));

      // --- 2. MÉTRICAS DE ACTIVIDAD ---
      const logins = events.filter((e) => e.event_name === 'user_login');
      setLoginsCount(logins.length);

      // Total de operaciones (búsquedas, comparaciones y gestión de listas)
      const ops = events.filter((e) =>
        ['product_searched', 'prices_compared', 'lista_sharing'].includes(e.event_name)
      );
      setTotalOperations(ops.length);

      // Cálculo de Tiempo de Sesión y Puntos de Abandono por session_id
      const sessionMap: Record<string, { first: Date; last: Date; lastPath: string }> = {};

      events.forEach((e) => {
        if (!e.session_id) return;
        const time = new Date(e.created_at);
        const path = e.metadata?.path || e.event_name;

        if (!sessionMap[e.session_id]) {
          sessionMap[e.session_id] = { first: time, last: time, lastPath: path };
        } else {
          if (time < sessionMap[e.session_id].first) sessionMap[e.session_id].first = time;
          if (time > sessionMap[e.session_id].last) {
            sessionMap[e.session_id].last = time;
            sessionMap[e.session_id].lastPath = path;
          }
        }
      });

      const sessionKeys = Object.keys(sessionMap);
      setUniqueSessionsCount(sessionKeys.length);

      if (sessionKeys.length > 0) {
        const totalDuration = sessionKeys.reduce((acc, sid) => {
          const diffSec = (sessionMap[sid].last.getTime() - sessionMap[sid].first.getTime()) / 1000;
          return acc + diffSec;
        }, 0);
        setAvgSessionDurationSec(Math.round(totalDuration / sessionKeys.length));
      } else {
        setAvgSessionDurationSec(0);
      }

      // Puntos de Abandono (Última vista registrada de cada sesión)
      const exitCounts: Record<string, number> = {};
      sessionKeys.forEach((sid) => {
        const exit = sessionMap[sid].lastPath;
        exitCounts[exit] = (exitCounts[exit] || 0) + 1;
      });
      const sortedExits = Object.entries(exitCounts)
        .map(([path, count]) => ({ path, count }))
        .sort((a, b) => b.count - a.count);
      setExitPages(sortedExits);

    } catch (err: any) {
      setError(err.message || 'Falla al procesar las métricas de acceso');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchMetrics();
  }, [fetchMetrics]);

  return {
    loading,
    error,
    totalVisits,
    uniqueSessionsCount,
    topUrls,
    deviceStats,
    browserStats,
    osStats,
    hourlyAccess,
    loginsCount,
    avgSessionDurationSec,
    totalOperations,
    exitPages,
    rawEvents,
    refetch: fetchMetrics,
  };
}