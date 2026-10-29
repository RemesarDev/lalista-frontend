'use client';

import { useSearchParams, useRouter } from 'next/navigation';
import { Suspense, useEffect, useRef } from 'react';
import { useBusqueda } from './_hooks/useBusqueda';
import { FiltrosDiferidosProvider } from './_hooks/useFiltrosDiferidos';
import { ProductCard } from './_components/ProductCard';
import { FiltrosBusqueda, NotaFiltros } from './_components/FiltrosBusqueda';
import { useListaStore } from '@/app/_store/store';
import StickySearch from '@/app/_components/global/StickySearch';
import BaseContainer from '@/app/_components/global/BaseContainer';
import { avisar, acortarNombre } from '@/app/_lib/avisos';
import { formatearNombre } from '@/app/_lib/utils/formatters';

export const dynamic = 'force-dynamic';

function ResultadosBusqueda() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const query = searchParams.get('q') || "";
  const setUltimaBusqueda = useListaStore((state) => state.setUltimaBusqueda);
  // Parametros para agregar alternativas
  const modo = searchParams.get('modo');
  const grupoId = searchParams.get('grupoId');
  const esModoAlternativa = modo === 'alternativa' && Boolean(grupoId);

  // Los filtros viven en la URL: se pueden compartir los links y el boton
  // "atras" del navegador deshace cada filtro sin logica extra. Lo que el
  // usuario va tocando pasa primero por useFiltrosDiferidos, que espera a que
  // termine de elegir antes de escribir la URL.
  const categoria = searchParams.get('categoria') || "";
  const etiquetasParam = searchParams.get('etiquetas') || "";
  const etiquetas = etiquetasParam ? etiquetasParam.split(',').filter(Boolean) : [];

  // La busqueda usa los filtros de la URL, no los marcados en pantalla: asi
  // solo se pide al servidor lo que ya se aplico.
  const { productos, cargando, cargandoMas, hayMas, cargarMas } = useBusqueda(
    query,
    categoria,
    etiquetas
  );
  const terminoLimpio = query.trim();
  const hayFiltro = terminoLimpio.length >= 3 || categoria !== '' || etiquetas.length > 0;
  const lista = useListaStore((state) => state.lista);
  const agregarProducto = useListaStore((state) => state.agregarProducto);
  const actualizarCantidadGrupo = useListaStore((state) => state.actualizarCantidadGrupo);
  const eliminarOpcion = useListaStore((state) => state.eliminarOpcion);

  const observerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const p = new URLSearchParams();
    if (query) p.set('q', query);
    if (categoria) p.set('categoria', categoria);
    if (etiquetasParam) p.set('etiquetas', etiquetasParam);
    setUltimaBusqueda(p.toString());
  }, [query, categoria, etiquetasParam, setUltimaBusqueda]);

  useEffect(() => {
    if (!hayMas || cargandoMas || cargando) return;

    const el = observerRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          cargarMas();
        }
      },
      {
        root: null,
        rootMargin: '250px',
        threshold: 0.1,
      }
    );

    observer.observe(el);

    return () => {
      observer.disconnect();
    };
  }, [hayMas, cargandoMas, cargando, cargarMas]);

    const handleAgregar = (producto: (typeof productos)[number], cantidad: number) => {
    // En modo alternativa, buscamos si ya existe dentro del grupo de destino específico
    if (esModoAlternativa && grupoId) {
      const grupoDestino = lista.find((g) => g.grupoId === grupoId);
      const yaExisteEnGrupo = grupoDestino?.opciones.some((op) => op.id === producto.id);

      if (cantidad <= 0) {
        if (yaExisteEnGrupo) eliminarOpcion(grupoId as string, producto.id);
        return;
      }

      if (!yaExisteEnGrupo) {
        agregarProducto(
          {
            id: producto.id,
            nombre: producto.nombre,
            url_imagen: producto.url_imagen,
            sucursales: producto.sucursales || [],
            cantidadOpcion: 1,
          },
          grupoId as string
        );
        avisar.exito(`Sumaste ${acortarNombre(formatearNombre(producto.nombre))} como alternativa`);
        router.push('/mi-lista');
      }
      return;
    }

    // Flujo normal fuera del modo alternativa
    const grupoAsociado = lista.find((grupo) =>
      grupo.opciones.some((opcion) => opcion.id === producto.id)
    );

    if (cantidad <= 0) {
      if (grupoAsociado) eliminarOpcion(grupoAsociado.grupoId, producto.id);
      return;
    }

    if (!grupoAsociado) {
      agregarProducto({
        id: producto.id,
        nombre: producto.nombre,
        url_imagen: producto.url_imagen,
        sucursales: producto.sucursales || [],
        cantidadOpcion: 1,
      });
      // Solo al sumar un producto nuevo: subir la cantidad ya se ve en la tarjeta.
      avisar.productoAgregado(formatearNombre(producto.nombre), () => router.push('/mi-lista'));
    } else {
      actualizarCantidadGrupo(grupoAsociado.grupoId, cantidad);
    }
  };

  // Los chips de filtros viven en la franja fija del buscador (ver
  // BuscarVista). Aca solo queda la aclaracion sobre las etiquetas activas.
  if (cargando) return (
    <>
      <NotaFiltros />
      <div className="col-span-2 flex flex-col items-center justify-center py-16 gap-3 text-slate-400">
        <span className="text-5xl animate-bounce">🛒</span>
        <p className="text-sm">Buscando precios en tu zona...</p>
      </div>
    </>
  );

  if (!hayFiltro) return (
    <div className="col-span-2 flex flex-col items-center justify-center py-16 gap-2 text-center text-slate-400 px-4">
      <span className="text-4xl">🔎</span>
      {terminoLimpio.length > 0 ? (
        <p className="text-sm font-medium">
          Escribí al menos <strong className="text-orange-500">3 letras</strong> para buscar.
        </p>
      ) : (
        <>
          <p className="text-sm font-medium">¿Qué producto buscás hoy?</p>
          <p className="text-xs">
            Escribí un <strong className="text-orange-500">término</strong> en el buscador (por ejemplo, leche o arroz) o elegí una <strong className="text-orange-500">categoría</strong>.
          </p>
        </>
      )}
    </div>
  );
  if (!cargando && productos.length === 0) return (
    <>
      <NotaFiltros />
      <div className="col-span-2 flex flex-col items-center justify-center py-16 gap-2 text-center text-slate-400 px-4">
        <span className="text-4xl">🔍</span>
        <p className="text-sm font-medium">No se encontraron resultados en tu zona.</p>
        {etiquetas.length > 1 ? (
          <p className="text-xs">Probá quitando alguno de los filtros: pocos productos cumplen varios a la vez.</p>
        ) : (
          <p className="bold text-xs">Cambia la <strong className="text-orange-500"> ubicación</strong> del GPS,<br/><strong className="text-orange-500"> el radio</strong> de busqueda,<br/> o el <strong className="text-orange-500"> término</strong> ingresado.</p>
        )}
      </div>
    </>
  );

  return (
    <div className="flex flex-col gap-6">
      <NotaFiltros />

      {/* Banner de Modo Alternativa */}
      {esModoAlternativa && (
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-3 flex items-center justify-between text-xs text-amber-600 dark:text-amber-400">
          <span>
            💡 Seleccioná un producto para agregarlo como <strong>alternativa</strong> a la lista.
          </span>
          <button
            onClick={() => router.push('/mi-lista')}
            className="underline font-semibold hover:opacity-80 transition-opacity"
          >
            Cancelar
          </button>
        </div>
      )}

      {/* Grilla de productos */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 md:gap-4">
        {productos.map((prod, index) => (
          <ProductCard
            key={prod.id}
            producto={prod}
            onAgregar={handleAgregar}
            isPriority={index < 2}
          />
        ))}
      </div>

      {/* Centinela e indicador de carga de páginas adicionales */}
      {hayMas && (
        <div 
          ref={observerRef} 
          className="col-span-full py-6 flex flex-col items-center justify-center gap-2 text-slate-400"
        >
          {cargandoMas ? (
            <div className="flex items-center gap-2 text-xs font-medium">
              <span className="w-4 h-4 border-2 border-orange-500 border-t-transparent rounded-full animate-spin" />
              Cargando más productos...
            </div>
          ) : (
            <button
              onClick={cargarMas}
              className="px-4 py-1.5 text-xs text-orange-500 border border-orange-500/30 rounded-full hover:bg-orange-500/10 transition-colors"
            >
              Cargar más resultados
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default function BuscarVista() {
  return (
    <Suspense fallback={<p className="text-center text-slate-400 py-10">Cargando...</p>}>
      {/* El menu de categorias y los chips comparten la misma espera antes de
          buscar. Los dos van en la franja fija del buscador, asi se pueden
          usar aunque el usuario haya bajado mucho en la lista. Los chips se
          muestran siempre, no solo con un filtro activo: tienen que poder
          elegirse sin elegir antes una categoria. */}
      <FiltrosDiferidosProvider>
        <StickySearch>
          <FiltrosBusqueda />
        </StickySearch>
        <BaseContainer>
          <ResultadosBusqueda />
        </BaseContainer>
      </FiltrosDiferidosProvider>
    </Suspense>
  );
}