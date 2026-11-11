'use client';

interface Props {
  loginsCount: number;
  avgSessionDurationSec: number;
  totalOperations: number;
  recordsCreated: number;
  recordsUpdated: number;
  recordsDeleted: number;
  exitPages: { path: string; count: number }[];
}

export function ActivityMetricsSection({
  loginsCount,
  avgSessionDurationSec,
  totalOperations,
  recordsCreated,
  recordsUpdated,
  recordsDeleted,
  exitPages,
}: Props) {
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
  };

  return (
    <div className="space-y-6">
      {/* Tarjetas KPI de Actividad General */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-lg border border-gray-200 shadow-sm">
          <p className="text-sm font-medium text-gray-500">Cantidad de Logins</p>
          <p className="text-3xl font-bold text-gray-900 mt-1">{loginsCount}</p>
        </div>
        <div className="bg-white p-5 rounded-lg border border-gray-200 shadow-sm">
          <p className="text-sm font-medium text-gray-500">Tiempo Promedio de Sesión</p>
          <p className="text-3xl font-bold text-emerald-600 mt-1">{formatTime(avgSessionDurationSec)}</p>
        </div>
        <div className="bg-white p-5 rounded-lg border border-gray-200 shadow-sm">
          <p className="text-sm font-medium text-gray-500">Operaciones Totales</p>
          <p className="text-3xl font-bold text-indigo-600 mt-1">{totalOperations}</p>
        </div>
      </div>

      {/* Desglose del CRUD (Registros Creados, Modificados y Eliminados) */}
      <div className="bg-white p-5 rounded-lg border border-gray-200 shadow-sm">
        <h3 className="text-base font-semibold text-gray-900 mb-1">Actividad del Sistema (CRUD)</h3>
        <p className="text-xs text-gray-500 mb-4">Altas, actualizaciones y bajas persistidas en listas, miembros, direcciones y cuentas.</p>
        
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 bg-emerald-50 rounded-lg border border-emerald-100 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-emerald-700 uppercase tracking-wider">Creados</p>
              <p className="text-2xl font-bold text-emerald-900 mt-0.5">{recordsCreated}</p>
            </div>
            <div className="p-2 bg-emerald-200/50 rounded-md text-emerald-700">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
            </div>
          </div>

          <div className="p-4 bg-amber-50 rounded-lg border border-amber-100 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-amber-700 uppercase tracking-wider">Modificados</p>
              <p className="text-2xl font-bold text-amber-900 mt-0.5">{recordsUpdated}</p>
            </div>
            <div className="p-2 bg-amber-200/50 rounded-md text-amber-700">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
            </div>
          </div>

          <div className="p-4 bg-rose-50 rounded-lg border border-rose-100 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-rose-700 uppercase tracking-wider">Eliminados</p>
              <p className="text-2xl font-bold text-rose-900 mt-0.5">{recordsDeleted}</p>
            </div>
            <div className="p-2 bg-rose-200/50 rounded-md text-rose-700">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
            </div>
          </div>
        </div>
      </div>

      {/* Puntos de Abandono (Exit Rate) */}
      <div className="bg-white p-5 rounded-lg border border-gray-200 shadow-sm">
        <h3 className="text-base font-semibold text-gray-900 mb-2">Puntos de Abandono de Sesión</h3>
        <p className="text-xs text-gray-500 mb-4">Última página o evento registrado por los usuarios antes de finalizar su interacción.</p>
        
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left text-gray-600">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-3 py-2">Última Vista / Acción</th>
                <th className="px-3 py-2 text-right">Sesiones Finalizadas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {exitPages.slice(0, 7).map((item, idx) => (
                <tr key={idx} className="hover:bg-gray-50">
                  <td className="px-3 py-2 font-mono text-xs text-rose-600">{item.path}</td>
                  <td className="px-3 py-2 text-right font-semibold text-gray-800">{item.count}</td>
                </tr>
              ))}
              {exitPages.length === 0 && (
                <tr><td colSpan={2} className="px-3 py-4 text-center text-gray-400">Sin datos de sesión suficientes</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}