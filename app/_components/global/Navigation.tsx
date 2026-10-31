'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ListIcon, MagnifyingGlassIcon, ScalesIcon } from '@phosphor-icons/react/dist/ssr';
import { LaliIcon } from '@/app/_components/global/LaliIcon';
import { useListaStore } from '@/app/_store/store';

const CLAVE_VISTO = 'lalista-comparar-visto';

export default function Navigation() {
  const totalEnLista = useListaStore((state) => state.lista.length);
  const user = useListaStore((state) => state.user);
  const pathname = usePathname();

  const [flashColor, setFlashColor] = useState<'up' | 'down' | null>(null);
  const prevTotalRef = useRef(totalEnLista);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [ultimoVisto, setUltimoVisto] = useState<number | null>(null);
  const [pulso, setPulso] = useState(false);
  const puntoVisibleRef = useRef(false);
  const totalPulsoRef = useRef(totalEnLista);
  const pulsoTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const ultimaBusqueda = useListaStore((state) => state.ultimaBusqueda);
  
  useEffect(() => {
    const guardado = window.localStorage.getItem(CLAVE_VISTO);
    setUltimoVisto(guardado !== null ? Number(guardado) : 0);
  }, []);

  useEffect(() => {
    const prev = prevTotalRef.current;

    if (prev !== totalEnLista) {
      setFlashColor(totalEnLista > prev ? 'up' : 'down');

      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      timeoutRef.current = setTimeout(() => {
        setFlashColor(null);
      }, 1000);

      prevTotalRef.current = totalEnLista;
    }
  }, [totalEnLista]);

  useEffect(() => {
    if (pathname === '/comparativa') {
      setUltimoVisto(totalEnLista);
      window.localStorage.setItem(CLAVE_VISTO, String(totalEnLista));
    }
  }, [pathname, totalEnLista]);

  const isActive = (path: string) => pathname === path;

  const mostrarPunto =
    ultimoVisto !== null &&
    totalEnLista > 0 &&
    totalEnLista !== ultimoVisto &&
    !isActive('/comparativa');

  // pulso cuando se suma un producto
  useEffect(() => {
    const subio = totalEnLista > totalPulsoRef.current;
    const recienAparece = mostrarPunto && !puntoVisibleRef.current;

    totalPulsoRef.current = totalEnLista;
    puntoVisibleRef.current = mostrarPunto;

    if (!mostrarPunto) {
      setPulso(false);
      return;
    }

    if (subio || recienAparece) {
      setPulso(true);
      if (pulsoTimeoutRef.current) clearTimeout(pulsoTimeoutRef.current);
      pulsoTimeoutRef.current = setTimeout(() => setPulso(false), 500);
    }
  }, [mostrarPunto, totalEnLista]);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      if (pulsoTimeoutRef.current) clearTimeout(pulsoTimeoutRef.current);
    };
  }, []);

  const badgeColorClass =
    flashColor === 'up'
      ? 'bg-green-500'
      : flashColor === 'down'
        ? 'bg-red-500'
        : 'bg-primary-400';

  return (
    // En mobile es la barra inferior; desde md pasa a ser una barra vertical
    // flotante al costado izquierdo, centrada en el alto de la pantalla.
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-accent-300 py-2 px-6 z-50 shadow-[0_-4px_12px_rgba(0,0,0,0.03)] md:bottom-auto md:right-auto md:left-4 md:top-1/2 md:-translate-y-1/2 md:border md:rounded-2xl md:px-2 md:py-4 md:shadow-lg">
      <div className="flex items-center justify-around max-w-md mx-auto md:flex-col md:gap-5 md:max-w-none">
        {/* BUSCAR */}
        <Link
          href={ultimaBusqueda ? `/buscar?${ultimaBusqueda}` : '/buscar'}
          className={`flex flex-col items-center gap-0.5 md:w-16 transition ${isActive('/buscar') ? 'text-primary-400' : 'text-slate-400 hover:text-primary-500'}`}
        >
          <MagnifyingGlassIcon className="w-6 h-6" strokeWidth={1.5} />
          <span className="text-[10px] font-semibold font-sans">Buscar</span>
        </Link>

        {/* MI LISTA */}
        <Link
          href="/mi-lista"
          className={`flex flex-col items-center gap-0.5 md:w-16 transition relative ${isActive('/mi-lista') ? 'text-primary-400' : 'text-slate-400 hover:text-primary-500'}`}
        >
          {/* Lali, la mascota: en linea (gris, como los demas) cuando no es la
              seccion actual, y a color cuando si, como el relleno de los otros. */}
          <LaliIcon className="w-6 h-6" variante={isActive('/mi-lista') ? 'color' : 'linea'} />
          <span className="text-[10px] font-semibold font-sans">Mi Lista</span>
          {totalEnLista > 0 && (
            <span
              className={`absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-bold text-white transition-colors duration-500 ${badgeColorClass}`}
            >
              {totalEnLista}
            </span>
          )}
        </Link>

        {/* COMPARAR */}
        <Link
          href="/comparativa"
          className={`flex flex-col items-center gap-0.5 md:w-16 transition relative ${isActive('/comparativa') ? 'text-primary-400' : 'text-slate-400 hover:text-primary-500'}`}
        >
          <ScalesIcon className="w-6 h-6" weight={isActive('/comparativa') ? 'fill' : 'light'} />
          <span className="text-[10px] font-semibold font-sans">Comparar</span>
          {mostrarPunto && (
            <span
              aria-hidden="true"
              className={`absolute -top-0.5 right-0 h-2 w-2 rounded-full bg-primary-400 ring-2 ring-white transition-transform duration-300 ${pulso ? 'scale-150' : 'scale-100'}`}
            />
          )}
        </Link>

        {user && (
          <Link
            href="/mis-listas"
            className={`flex flex-col items-center gap-0.5 md:w-16 transition ${isActive('/mis-listas') ? 'text-primary-400' : 'text-slate-400 hover:text-primary-500'}`}
          >
            <ListIcon className="w-6 h-6" weight={isActive('/mis-listas') ? 'fill' : 'light'} />
            <span className="text-[10px] font-semibold font-sans">Mis listas</span>
          </Link>
        )}
      </div>
    </nav>
  );
}