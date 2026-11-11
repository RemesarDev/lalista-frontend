'use client';

import { useState, useEffect, useCallback } from 'react';
import { getJson } from './getJson';

export interface MetricsFiltersState {
  startDate: string;
  endDate: string;
  region: string;
  search: string;
}

type Bucket = { bucket: string; total: number | string };
const aRecord = (rows: Bucket[]) => Object.fromEntries(rows.map((r) => [r.bucket, Number(r.total)]));

export function useAdminMetrics(filters: MetricsFiltersState) {
  const { startDate, endDate, region } = filters;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [overview, setOverview] = useState<any>(null);
  const [topUrls, setTopUrls] = useState<{ path: string; count: number }[]>([]);
  const [deviceStats, setDeviceStats] = useState<Record<string, number>>({});
  const [browserStats, setBrowserStats] = useState<Record<string, number>>({});
  const [osStats, setOsStats] = useState<Record<string, number>>({});
  const [hourlyAccess, setHourlyAccess] = useState<{ hour: number; count: number }[]>([]);
  const [exitPages, setExitPages] = useState<{ path: string; count: number }[]>([]);
  const [rawEvents, setRawEvents] = useState<any[]>([]);

  const fetchMetrics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const rango: Record<string, string> = {};
      if (startDate) rango.startDate = startDate;
      if (endDate) rango.endDate = endDate;
      if (region) rango.region = region;

      const q = (extra: Record<string, string> = {}) => new URLSearchParams({ ...rango, ...extra }).toString();
      const breakdown = (dimension: string, limit: number) =>
        getJson(`/api/admin/metrics/breakdown?${q({ dimension, limit: String(limit) })}`);

      const eventosParams = new URLSearchParams({
        limit: '50',
        ...(startDate && { startDate }),
        ...(endDate && { endDate }),
        ...(region && { search: region, field: 'region' }),
      });

      const [ov, urls, devices, browsers, oses, hours, exits, events] = await Promise.all([
        getJson(`/api/admin/metrics/overview?${q()}`),
        breakdown('path', 15),
        breakdown('device_type', 10),
        breakdown('browser', 10),
        breakdown('os', 10),
        breakdown('hour', 24),
        getJson(`/api/admin/metrics/exit-pages?${q({ limit: '15' })}`),
        getJson(`/api/admin/metrics?${eventosParams.toString()}`).catch(() => ({ data: [] })),
      ]);

      setOverview(ov.overview);
      setTopUrls(urls.breakdown.map((r: Bucket) => ({ path: r.bucket, count: Number(r.total) })));
      setDeviceStats(aRecord(devices.breakdown));
      setBrowserStats(aRecord(browsers.breakdown));
      setOsStats(aRecord(oses.breakdown));

      const porHora = aRecord(hours.breakdown);
      setHourlyAccess(Array.from({ length: 24 }, (_, h) => ({ hour: h, count: porHora[String(h).padStart(2, '0')] ?? 0 })));

      setExitPages(exits.exitPages.map((r: any) => ({ path: r.path, count: Number(r.exits) })));
      setRawEvents(events.data || []);
    } catch (err: any) {
      setError(err.message || 'Falla al procesar las métricas de acceso');
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate, region]);

  useEffect(() => {
    fetchMetrics();
  }, [fetchMetrics]);

  const o = overview ?? {};
  return {
    loading,
    error,
    totalVisits: Number(o.visits ?? 0),            // visita = sesión
    uniqueSessionsCount: Number(o.visits ?? 0),
    totalPageViews: Number(o.page_views ?? 0),
    topUrls,
    deviceStats,
    browserStats,
    osStats,
    hourlyAccess,
    loginsCount: Number(o.logins ?? 0),
    avgSessionDurationSec: Number(o.avg_session_seconds ?? 0),
    totalOperations: Number(o.operations ?? 0),
    recordsCreated: Number(o.records_created ?? 0),
    recordsUpdated: Number(o.records_updated ?? 0),
    recordsDeleted: Number(o.records_deleted ?? 0),
    exitPages,
    rawEvents,
    refetch: fetchMetrics,
  };
}