'use client';

interface Props {
  loginsCount: number;
  avgSessionDurationSec: number;
  totalOperations: number;
  exitPages: { path: string; count: number }[];
}

export function ActivityMetricsSection({
  loginsCount,
  avgSessionDurationSec,
  totalOperations,
  exitPages,
}: Props) {
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
  };

  return (
    <div className="space-y-6">
      {/* Tarjetas KPI de Actividad */}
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
          <p className="text-sm font-medium text-gray-500">Operaciones Realizadas</p>
          <p className="text-3xl font-bold text-indigo-600 mt-1">{totalOperations}</p>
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