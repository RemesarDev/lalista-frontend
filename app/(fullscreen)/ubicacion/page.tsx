'use client';

import Link from 'next/link';
import nextDynamic from 'next/dynamic';
import { CrosshairIcon, ArrowLeftIcon } from '@phosphor-icons/react/dist/ssr';
import { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

// Componentes y Hooks modulares
import BuscadorUbicacion from './_components/BuscadorUbicacion';
import ControlesZoom from './_components/ControlesZoom'; 
import SliderVertical from './_components/SliderVertical';
import { useUbicacion } from './_hooks/useUbicacion';
import { useListaStore } from '@/app/_store/store';

const MapaInteractivo = nextDynamic(
  () => import('./_components/MapaInteractivo'),
  { 
    ssr: false,
    loading: () => (
      <div className="absolute inset-0 w-full h-full bg-slate-100 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-900 border-t-transparent" />
          <p className="text-xs font-semibold text-slate-500">Cargando mapa interactivo...</p>
        </div>
      </div>
    )
  }
);

export const dynamic = 'force-dynamic';

export default function UbicacionVista() {
  return (
    <Suspense fallback={
      <div className="flex h-screen w-full items-center justify-center bg-slate-100">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-900 border-t-transparent" />
          <p className="text-xs font-semibold text-slate-500">Cargando mapa...</p>
        </div>
      </div>
    }>
      <ContenidoMapa />
    </Suspense>
  );
}

function ContenidoMapa() {
  const [isFocused, setIsFocused] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();

  // Captura de parámetros para el pin de la sucursal (si viene desde CardComercioAlternativo / Ganador)
  const sucursalLat = searchParams.get('sucursalLat');
  const sucursalLng = searchParams.get('sucursalLng');
  const sucursalNombre = searchParams.get('sucursalNombre');

  const marcadorSucursal = (sucursalLat && sucursalLng) ? {
    coordenadas: {
      lat: parseFloat(sucursalLat),
      lng: parseFloat(sucursalLng),
    },
    nombre: sucursalNombre || undefined,
  } : null;

  const sucursalesCercanas = useListaStore((state) => state.sucursalesCercanas);

  const {
    radio, setRadio,
    zoom, setZoom,
    direccion, setDireccion,
    cargandoGps,
    coordenadas,
    sugerencias, setSugerencias,
    obtenerGeolocalizacionReal,
    manejarKeyDownInput,
    manejarSeleccionDireccion,
    errorSugerencias,
    coordenadasPendientes,
    manejarClickMapa,
    confirmarYBuscarSucursales,
    cargandoSucursales,
  } = useUbicacion();
  
  return (
    <div className="relative w-full overflow-hidden font-sans bg-slate-100" style={{ height: '100dvh' }}>
      
      {/* MAPA INTERACTIVO (CON MARCADOR OPCIONAL DE SUCURSAL) */}
      <MapaInteractivo 
        coordenadas={coordenadasPendientes || coordenadas} 
        zoom={zoom} 
        setZoom={setZoom} 
        radio={radio} 
        onMapClick={manejarClickMapa}
        marcadorSucursal={marcadorSucursal}
        sucursalesCercanas={sucursalesCercanas} 
      />

      {/* BOTÓN VOLVER */}
      <Link 
        href="/" 
        className="absolute top-4 left-4 z-30 bg-white border border-slate-200/80 shadow-xl p-3.5 rounded-xl flex items-center justify-center text-slate-700 hover:bg-slate-50 active:scale-95 transition-all"
      >
        <ArrowLeftIcon weight="bold" className="text-xs" />
      </Link>

      {/* BUSCADOR MODULARIZADO */}
      <BuscadorUbicacion 
        direccion={direccion}
        setDireccion={setDireccion}
        isFocused={isFocused}
        setIsFocused={setIsFocused}
        sugerencias={sugerencias}
        setSugerencias={setSugerencias}
        onKeyDownInput={manejarKeyDownInput}
        onSeleccionDireccion={manejarSeleccionDireccion}
        errorSugerencias={errorSugerencias}
      />

      {/* CONTROLES DEL COSTADO DERECHO: zoom, radio y GPS van en una sola
          columna, entre el buscador y el botón de guardar. Antes cada uno se
          ubicaba por su cuenta y en pantallas bajas (zoom del celular o
          pantalla horizontal) se pisaban. La barra de km se achica si falta alto. */}
      <div
        className="absolute right-4 top-20 z-30 flex flex-col items-center gap-3 pointer-events-none"
        style={{ bottom: 'calc(5.5rem + env(safe-area-inset-bottom))' }}
      >
        <ControlesZoom zoom={zoom} setZoom={setZoom} />

        <SliderVertical
          value={radio}
          min={1}
          max={10}
          step={0.1}
          onChange={setRadio}
          isFocused={isFocused}
        />

        {/* BOTÓN GPS */}
        <button 
          onClick={obtenerGeolocalizacionReal}
          disabled={cargandoGps || cargandoSucursales}
          className={`shrink-0 bg-slate-900 hover:bg-slate-800 active:scale-[0.92] text-white p-4 rounded-full shadow-2xl flex items-center justify-center transition-all duration-300 border border-slate-800 cursor-pointer 
            ${isFocused ? 'opacity-10 pointer-events-none' : 'opacity-100 pointer-events-auto'} 
            ${cargandoGps ? 'animate-pulse opacity-50 cursor-wait' : ''}`}
        >
          <CrosshairIcon weight="fill" className={`text-xl text-red-400 ${cargandoGps ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* BOTÓN GUARDAR UBICACIÓN FILTRO */}
      <div 
        className={`absolute bottom-0 left-0 right-0 z-30 flex justify-center pb-6 transition-all duration-300 ${isFocused ? 'opacity-10 pointer-events-none' : 'opacity-100'}`}
        style={{ paddingBottom: 'calc(1.5rem + env(safe-area-inset-bottom))' }}
      >
        <button
          onClick={async () => {
            if (!coordenadasPendientes) return;

            // 1. Ejecuta la confirmación + la búsqueda de sucursales en Supabase
            await confirmarYBuscarSucursales();

            // 2. Volver a la búsqueda que el usuario estaba mirando.
            // `ultimaBusqueda` la guarda /buscar cada vez que se muestra, venga
            // de donde venga (buscador del inicio, chips de categoría, filtros),
            // y trae término + categoría + etiquetas. No se persiste, así que
            // si la página se recargó caemos al último término escrito en el
            // buscador, si es reciente.
            const { ultimaBusqueda, terminoBusqueda, timeTerminoBusqueda } = useListaStore.getState();
            const esReciente = (Date.now() - timeTerminoBusqueda) < (60 * 60 * 1000);

            if (ultimaBusqueda) {
              router.push(`/buscar?${ultimaBusqueda}`);
            } else if (terminoBusqueda && esReciente) {
              router.push(`/buscar?q=${encodeURIComponent(terminoBusqueda)}`);
            } else {
              router.push('/buscar');
            }
          }}
          disabled={!coordenadasPendientes || cargandoSucursales}
          className={`px-6 py-3.5 rounded-2xl font-bold text-sm shadow-2xl transition-all duration-300 active:scale-95 flex items-center justify-center gap-2
            ${coordenadasPendientes && !cargandoSucursales
              ? 'bg-slate-900 text-white border border-slate-800 hover:bg-slate-800 cursor-pointer' 
              : 'bg-white text-slate-400 border border-slate-200 cursor-not-allowed'
            }`}
        >
          {cargandoSucursales ? (
            <>
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              Buscando sucursales...
            </>
          ) : coordenadasPendientes ? (
            '📍 Guardar ubicación para filtrar'
          ) : (
            'Elegí una ubicación'
          )}
        </button>
      </div>
    </div>
  );
}