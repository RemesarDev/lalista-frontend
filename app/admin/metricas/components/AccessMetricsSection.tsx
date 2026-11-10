'use client';

interface Props {
  totalVisits: number;
  uniqueSessionsCount: number;
  topUrls: { path: string; count: number }[];
  deviceStats: Record<string, number>;
  browserStats: Record<string, number>;
  osStats: Record<string, number>;
  hourlyAccess: { hour: number; count: number }[];
}

export function AccessMetricsSection({
  totalVisits,
  uniqueSessionsCount,
  topUrls,
  deviceStats,
  browserStats,
  osStats,
  hourlyAccess,
}: Props) {
  return (
    <div className="space-y-6">
      {/* Tarjetas KPI */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white p-5 rounded-lg border border-gray-200 shadow-sm">
          <p className="text-sm font-medium text-gray-500">Total de Visitas (Page Views)</p>
          <p className="text-3xl font-bold text-gray-900 mt-1">{totalVisits}</p>
        </div>
        <div className="bg-white p-5 rounded-lg border border-gray-200 shadow-sm">
          <p className="text-sm font-medium text-gray-500">Sesiones Únicas (`session_id`)</p>
          <p className="text-3xl font-bold text-blue-600 mt-1">{uniqueSessionsCount}</p>
        </div>
      </div>

      {/* URLs más visitadas & Horario de acceso */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-5 rounded-lg border border-gray-200 shadow-sm">
          <h3 className="text-base font-semibold text-gray-900 mb-4">URLs Más Visitadas</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left text-gray-600">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-3 py-2">Ruta (Path)</th>
                  <th className="px-3 py-2 text-right">Visitas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {topUrls.slice(0, 7).map((item, idx) => (
                  <tr key={idx} className="hover:bg-gray-50">
                    <td className="px-3 py-2 font-mono text-xs text-blue-600">{item.path}</td>
                    <td className="px-3 py-2 text-right font-semibold text-gray-800">{item.count}</td>
                  </tr>
                ))}
                {topUrls.length === 0 && (
                  <tr><td colSpan={2} className="px-3 py-4 text-center text-gray-400">Sin datos registrados</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white p-5 rounded-lg border border-gray-200 shadow-sm">
          <h3 className="text-base font-semibold text-gray-900 mb-4">Horario de Acceso (Hora Local)</h3>
          <div className="flex items-end gap-1 h-44 pt-4">
            {hourlyAccess.map((item) => {
              const max = Math.max(...hourlyAccess.map((h) => h.count), 1);
              const heightPct = Math.round((item.count / max) * 100);
              return (
                <div key={item.hour} className="flex-1 flex flex-col items-center gap-1 group relative">
                  <div className="text-[10px] text-gray-400 hidden group-hover:block absolute -top-5 bg-gray-800 text-white px-1 rounded">
                    {item.count}
                  </div>
                  <div
                    style={{ height: `${heightPct}%` }}
                    className="w-full bg-indigo-500 rounded-t hover:bg-indigo-600 transition-all min-h-[2px]"
                  />
                  {item.hour % 4 === 0 && (
                    <span className="text-[10px] text-gray-400 mt-1">{item.hour}h</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Dispositivo, Navegador y Sistema Operativo */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatGroup title="Tipo de Dispositivo" stats={deviceStats} color="bg-emerald-500" />
        <StatGroup title="Navegador Utilizado" stats={browserStats} color="bg-sky-500" />
        <StatGroup title="Sistema Operativo" stats={osStats} color="bg-purple-500" />
      </div>
    </div>
  );
}

function StatGroup({ title, stats, color }: { title: string; stats: Record<string, number>; color: string }) {
  const entries = Object.entries(stats);
  const total = entries.reduce((acc, [, val]) => acc + val, 0) || 1;

  return (
    <div className="bg-white p-5 rounded-lg border border-gray-200 shadow-sm">
      <h3 className="text-base font-semibold text-gray-900 mb-3">{title}</h3>
      <div className="space-y-3">
        {entries.map(([label, count]) => {
          const pct = Math.round((count / total) * 100);
          return (
            <div key={label}>
              <div className="flex justify-between text-xs text-gray-600 mb-1">
                <span className="capitalize font-medium">{label}</span>
                <span>{count} ({pct}%)</span>
              </div>
              <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                <div style={{ width: `${pct}%` }} className={`h-full ${color}`} />
              </div>
            </div>
          );
        })}
        {entries.length === 0 && <p className="text-xs text-gray-400">Sin información capturada</p>}
      </div>
    </div>
  );
}