'use client';

import { useState } from 'react';
import { useAdminMetrics } from './hooks/useAdminMetrics';
import { useBusinessMetrics } from './hooks/useBusinessMetrics';
import { AccessMetricsSection } from './components/AccessMetricsSection';
import { ActivityMetricsSection } from './components/ActivityMetricsSection';
import { BusinessMetricsSection } from './components/BusinessMetricsSection';

export default function AdminMetricsPage() {
  const [activeTab, setActiveTab] = useState<'access' | 'activity' | 'business'>('access');
  const [filters, setFilters] = useState({
    startDate: '',
    endDate: '',
    region: '',
    search: '',
  });

  const adminData = useAdminMetrics(filters);
  const businessData = useBusinessMetrics(filters);

  const isLoading = adminData.loading || businessData.loading;

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Panel de Métricas Analíticas</h1>
          <p className="text-sm text-gray-500">Métricas de Acceso, Actividad y Negocio en tiempo real</p>
        </div>

        {/* Filtro de Fechas y Región */}
        <div className="flex flex-wrap items-center gap-2 bg-white p-2 rounded-lg border border-gray-200 shadow-sm text-xs">
          <input
            type="date"
            value={filters.startDate}
            onChange={(e) => setFilters((f) => ({ ...f, startDate: e.target.value }))}
            className="border rounded px-2 py-1 text-gray-700"
          />
          <span className="text-gray-400">a</span>
          <input
            type="date"
            value={filters.endDate}
            onChange={(e) => setFilters((f) => ({ ...f, endDate: e.target.value }))}
            className="border rounded px-2 py-1 text-gray-700"
          />
          <input
            type="text"
            placeholder="Filtrar por Región/Provincia..."
            value={filters.region}
            onChange={(e) => setFilters((f) => ({ ...f, region: e.target.value }))}
            className="border rounded px-2 py-1 text-gray-700 w-40"
          />
        </div>
      </div>

      {/* Pestañas de Navegación del Panel */}
      <div className="flex border-b border-gray-200">
        <button
          onClick={() => setActiveTab('access')}
          className={`py-2 px-4 font-medium text-sm border-b-2 transition-all ${
            activeTab === 'access'
              ? 'border-blue-600 text-blue-600 font-semibold'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          1. Métricas de Acceso
        </button>
        <button
          onClick={() => setActiveTab('activity')}
          className={`py-2 px-4 font-medium text-sm border-b-2 transition-all ${
            activeTab === 'activity'
              ? 'border-blue-600 text-blue-600 font-semibold'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          2. Métricas de Actividad
        </button>
        <button
          onClick={() => setActiveTab('business')}
          className={`py-2 px-4 font-medium text-sm border-b-2 transition-all ${
            activeTab === 'business'
              ? 'border-blue-600 text-blue-600 font-semibold'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          3. Métricas del Negocio
        </button>
      </div>

      {/* Estado de Carga */}
      {isLoading && (
        <div className="py-12 text-center text-gray-500 text-sm">
          Cargando datos del servidor Hono y Supabase...
        </div>
      )}

      {/* Renderizado Condicional por Pestaña */}
      {!isLoading && (
        <>
          {activeTab === 'access' && (
            <AccessMetricsSection
              totalVisits={adminData.totalVisits}
              uniqueSessionsCount={adminData.uniqueSessionsCount}
              topUrls={adminData.topUrls}
              deviceStats={adminData.deviceStats}
              browserStats={adminData.browserStats}
              osStats={adminData.osStats}
              hourlyAccess={adminData.hourlyAccess}
            />
          )}

          {activeTab === 'activity' && (
            <ActivityMetricsSection
              loginsCount={adminData.loginsCount}
              avgSessionDurationSec={adminData.avgSessionDurationSec}
              totalOperations={adminData.totalOperations}
              exitPages={adminData.exitPages}
              recordsCreated={adminData.recordsCreated}
              recordsUpdated={adminData.recordsUpdated}
              recordsDeleted={adminData.recordsDeleted}
            />
          )}

          {activeTab === 'business' && (
            <BusinessMetricsSection
              topProducts={businessData.topProducts}
              searchedTerms={businessData.searchedTerms}
              comparisonsByDay={businessData.comparisonsByDay}
            />
          )}
        </>
      )}
    </div>
  );
}