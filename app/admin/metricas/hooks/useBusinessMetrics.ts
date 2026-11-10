'use client';

import { useState, useEffect, useCallback } from 'react';
import { getJson } from './getJson';

export interface TopProduct {
  ean: string;
  productName: string;
  brand: string;
  comparisonCount: number;
}
export interface CategoriaRanking {
  categoriaId: number | null;
  categoria: string;
  total: number;
  productos: TopProduct[];
}

export function useBusinessMetrics(filters: { startDate?: string; endDate?: string; region?: string }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [topCategories, setTopCategories] = useState<CategoriaRanking[]>([]);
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

  const common = {
    ...(filters.startDate && { startDate: filters.startDate }),
    ...(filters.endDate && { endDate: filters.endDate }),
    ...(filters.region && { region: filters.region }),
  };

  const [terms, days] = await Promise.all([
    getJson(`/api/admin/metrics/breakdown?${new URLSearchParams({ ...common, dimension: 'search_term', limit: '15' })}`),
    getJson(`/api/admin/metrics/breakdown?${new URLSearchParams({ ...common, dimension: 'weekday', limit: '7' })}`),
    getJson(`/api/admin/metrics/ranking-categorias?${new URLSearchParams({ ...common, limit: '10', topProductos: '5' })}`),
  ]);

  setSearchedTerms(
    terms.breakdown.map((r: any) => ({
      term: r.bucket,
      count: Number(r.total),
      failed: Number(r.no_results) > 0 && Number(r.no_results) >= Number(r.total) / 2,
    }))
  );

  const nombres = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  const porDia: Record<number, number> = Object.fromEntries(
    days.breakdown.map((r: any) => [Number(r.bucket), Number(r.total)])
  );
  setComparisonsByDay([1, 2, 3, 4, 5, 6, 0].map((d) => ({ day: nombres[d], count: porDia[d] ?? 0 })));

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
      topCategories,
    };
  }