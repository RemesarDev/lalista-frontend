'use client';

import { useState, useEffect, useCallback } from 'react';

export interface TopProduct {
  ean: string;
  productName: string;
  brand: string;
  comparisonCount: number;
}

export function useBusinessMetrics(filters: { startDate?: string; endDate?: string; region?: string }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [topProducts, setTopProducts] = useState<TopProduct[]>([]);
  const [searchedTerms, setSearchedTerms] = useState<{ term: string; count: number; failed: boolean }[]>([]);
  const [comparisonsByDay, setComparisonsByDay] = useState<{ day: string; count: number }[]>([]);

  const fetchBusinessData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // 1. Ranking de productos (Base 1 + Base 2 RPC)
      const rankingParams = new URLSearchParams({
        limit: '15',
        ...(filters.startDate && { startDate: filters.startDate }),
        ...(filters.endDate && { endDate: filters.endDate }),
        ...(filters.region && { region: filters.region }),
      });

      const resRanking = await fetch(`/api/admin/metrics/ranking-productos?${rankingParams.toString()}`);
      const jsonRanking = await resRanking.json();

      if (jsonRanking.success) {
        setTopProducts(jsonRanking.ranking || []);
      }

      // 2. Términos de búsqueda (con límite amplio de 300)
      const eventsParams = new URLSearchParams({
        limit: '300',
        metricName: 'product_searched',
        ...(filters.startDate && { startDate: filters.startDate }),
        ...(filters.endDate && { endDate: filters.endDate }),
      });

      const resSearches = await fetch(`/api/admin/metrics?${eventsParams.toString()}`);
      const jsonSearches = await resSearches.json();

      if (jsonSearches.success) {
        const events: any[] = jsonSearches.data || [];
        const termMap: Record<string, { count: number; failedCount: number }> = {};

        events.forEach((e) => {
          const rawTerm = (e.metadata?.searchTerm || '').trim().toLowerCase();
          if (!rawTerm) return;
          const hasResults = e.metadata?.hasResults !== false;

          if (!termMap[rawTerm]) {
            termMap[rawTerm] = { count: 0, failedCount: 0 };
          }
          termMap[rawTerm].count += 1;
          if (!hasResults) termMap[rawTerm].failedCount += 1;
        });

        const sortedTerms = Object.entries(termMap)
          .map(([term, data]) => ({
            term,
            count: data.count,
            failed: data.failedCount > 0 && data.failedCount >= data.count / 2,
          }))
          .sort((a, b) => b.count - a.count);

        setSearchedTerms(sortedTerms);
      }

      // 3. Comparativas agrupadas por día de la semana
      const resCompared = await fetch(
        `/api/admin/metrics?${new URLSearchParams({ limit: '300', metricName: 'prices_compared' }).toString()}`
      );
      const jsonCompared = await resCompared.json();

      if (jsonCompared.success) {
        const events: any[] = jsonCompared.data || [];
        const daysOrder = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
        const dayCounts: Record<string, number> = {
          Lunes: 0, Martes: 0, Miércoles: 0, Jueves: 0, Viernes: 0, Sábado: 0, Domingo: 0
        };

        events.forEach((e) => {
          const d = new Date(e.created_at);
          if (!isNaN(d.getTime())) {
            const dayName = daysOrder[d.getDay()];
            dayCounts[dayName] = (dayCounts[dayName] || 0) + 1;
          }
        });

        setComparisonsByDay([
          { day: 'Lunes', count: dayCounts['Lunes'] },
          { day: 'Martes', count: dayCounts['Martes'] },
          { day: 'Miércoles', count: dayCounts['Miércoles'] },
          { day: 'Jueves', count: dayCounts['Jueves'] },
          { day: 'Viernes', count: dayCounts['Viernes'] },
          { day: 'Sábado', count: dayCounts['Sábado'] },
          { day: 'Domingo', count: dayCounts['Domingo'] },
        ]);
      }

    } catch (err: any) {
      setError(err.message || 'Error cargando métricas de negocio');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchBusinessData();
  }, [fetchBusinessData]);

  return {
    loading,
    error,
    topProducts,
    searchedTerms,
    comparisonsByDay,
    refetch: fetchBusinessData,
  };
}