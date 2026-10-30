'use client';

import { formatearDistancia, formatearNombre, formatearPrecio } from '@/app/_lib/utils/formatters';
import { type SucursalCarritoComparada, type CriterioComparacion } from '../_lib/Funciones-comparacion';
import { CrownIcon, MapPinIcon, TagIcon, StarIcon } from '@phosphor-icons/react/dist/ssr';
import { useRouter } from 'next/navigation';
import { verUbicacionSucursal } from '@/app/_lib/utils/navegacionMapa';

interface Props {
  sucursal: SucursalCarritoComparada;
  criterio?: CriterioComparacion; // <-- Recibimos el criterio actual
}

export const CardComercioGanador = ({ sucursal, criterio = 'mas_barata' }: Props) => {
  const router = useRouter();
  const distanciaTexto = formatearDistancia(sucursal.distancia);

  const handleIrAlMapa = () => {
    verUbicacionSucursal({
      router,
      latitud: sucursal.latitud,
      longitud: sucursal.longitud,
      nombre: sucursal.cadena,
    });
  };

  // Textos y subtítulos dinámicos según el criterio seleccionado
  const getConfiguracionCriterio = () => {
    switch (criterio) {
      case 'mas_cercana':
        return {
          subtitulo: 'Sucursal más cercana',
          iconoBadge: MapPinIcon,
        };
      case 'producto_preferido':
        return {
          subtitulo: 'Según tu producto preferido',
          iconoBadge: StarIcon,
        };
      case 'mas_barata':
      default:
        return {
          subtitulo: 'Mejor precio total',
          iconoBadge: TagIcon,
        };
    }
  };

  const config = getConfiguracionCriterio();
  const IconoBadge = config.iconoBadge;

  return (
    <div className="rounded-2xl border border-primary-200 bg-white p-3 shadow-sm ring-1 ring-primary-50">
      <div className="mb-2 flex items-start gap-2">
        <div className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-500 text-white shadow-sm">
          <CrownIcon weight="fill" size={16} />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-base md:text-[2rem] font-black leading-tight text-slate-900">
            {sucursal.cadena}
          </h2>
          <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest text-primary-500">
            <IconoBadge weight="fill" size={12} />
            {config.subtitulo}
          </p>
        </div>
      </div>

      <div 
        onClick={handleIrAlMapa}
        className="mb-2 flex items-start gap-2 cursor-pointer group rounded-lg p-1 -ml-1 transition-colors hover:bg-slate-100"
        title="Ver sucursal en el mapa"
      >
        <MapPinIcon weight="fill" size={15} className="mt-0.5 shrink-0 text-slate-500 group-hover:text-primary-600 transition-colors" />
        <p className="text-sm text-slate-600 group-hover:text-slate-900 group-hover:underline">
          {formatearNombre(sucursal.direccion)}
          {distanciaTexto && (
            <span className="ml-1 text-slate-500 font-medium">
              (a {distanciaTexto})
            </span>
          )}
        </p>
      </div>

      <div className="mb-2 rounded-xl bg-primary-50 px-3 py-2">
        <p className="mb-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
          Total de tu compra
        </p>
        <p className="text-2xl md:text-3xl font-black leading-none text-emerald-600">
          ${formatearPrecio(sucursal.total)}
        </p>
      </div>

      <p className="text-[10px] md:text-[11px] font-medium leading-snug text-slate-600">
        Esta sucursal contiene {' '}
        <span className="font-black text-slate-900">{sucursal.productosDisponibles}</span>{' '}
        de{' '}
        <span className="font-black text-slate-900">{sucursal.productos.length}</span>{' '}
        productos de tu lista
      </p>
    </div>
  );
};