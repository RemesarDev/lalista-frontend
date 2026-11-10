'use client';

import { TopProduct } from '../hooks/useBusinessMetrics';

interface Props {
  topProducts: TopProduct[];
  searchedTerms: { term: string; count: number; failed: boolean }[];
  comparisonsByDay: { day: string; count: number }[];
}

export function BusinessMetricsSection({ topProducts, searchedTerms, comparisonsByDay }: Props) {
  const maxComp = Math.max(...comparisonsByDay.map((d) => d.count), 1);

  return (
    <div className="space-y-6">
      {/* Comparativas por Día de la Semana */}
      <div className="bg-white p-5 rounded-lg border border-gray-200 shadow-sm">
        <h3 className="text-base font-semibold text-gray-900 mb-4">Comparativas Hechas por Día de Semana</h3>
        <div className="grid grid-cols-7 gap-2 pt-4 h-40 items-end">
          {comparisonsByDay.map((item) => {
            const heightPct = Math.round((item.count / maxComp) * 100);
            return (
              <div key={item.day} className="flex flex-col items-center gap-1 h-full justify-end">
                <span className="text-xs font-semibold text-gray-700">{item.count}</span>
                <div
                  style={{ height: `${heightPct}%` }}
                  className="w-full bg-amber-500 rounded-t hover:bg-amber-600 transition-all min-h-[4px]"
                />
                <span className="text-xs text-gray-500 font-medium truncate w-full text-center">{item.day}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Términos más buscados */}
        <div className="bg-white p-5 rounded-lg border border-gray-200 shadow-sm">
          <h3 className="text-base font-semibold text-gray-900 mb-4">Ranking de Términos Buscados</h3>
          <div className="space-y-2">
            {searchedTerms.slice(0, 8).map((item, idx) => (
              <div key={idx} className="flex items-center justify-between p-2 rounded bg-gray-50">
                <span className="text-sm font-medium text-gray-800 capitalize">
                  {item.term}
                  {item.failed && (
                    <span className="ml-2 text-[10px] bg-red-100 text-red-600 px-1.5 py-0.5 rounded font-normal">
                      Sin resultados
                    </span>
                  )}
                </span>
                <span className="text-xs font-semibold text-gray-500">{item.count} búsquedas</span>
              </div>
            ))}
            {searchedTerms.length === 0 && <p className="text-xs text-gray-400">Sin búsquedas registradas</p>}
          </div>
        </div>

        {/* Productos Más Presentes (Ranking Geolocalizado) */}
        <div className="bg-white p-5 rounded-lg border border-gray-200 shadow-sm">
          <h3 className="text-base font-semibold text-gray-900 mb-4">Productos Más Comparados por Locación</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left text-gray-600">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-3 py-2">Producto / Marca</th>
                  <th className="px-3 py-2 text-right">Comparaciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {topProducts.slice(0, 8).map((prod) => (
                  <tr key={prod.ean} className="hover:bg-gray-50">
                    <td className="px-3 py-2">
                      <p className="font-medium text-gray-900 text-xs truncate max-w-[220px]">{prod.productName}</p>
                      <p className="text-[10px] text-gray-400">{prod.brand} • EAN: {prod.ean}</p>
                    </td>
                    <td className="px-3 py-2 text-right font-bold text-emerald-600">{prod.comparisonCount}</td>
                  </tr>
                ))}
                {topProducts.length === 0 && (
                  <tr><td colSpan={2} className="px-3 py-4 text-center text-gray-400">Sin comparaciones para esta zona</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}