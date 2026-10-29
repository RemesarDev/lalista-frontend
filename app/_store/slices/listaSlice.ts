import { StateCreator } from 'zustand';
import type { StoreState } from '../store';
import type { Producto } from '@/app/_types/productos';

export interface CacheResultadosBusqueda {
  clave: string;
  productos: Producto[];
  pagina: number;
  hayMas: boolean;
  actualizadoEn: number;
}

export interface SucursalBusqueda { 
  cadena: string;
  direccion: string;
  precio: number;
  id_comercio: number;
  id_bandera: number;
  distancia?: number | null;
  latitud?: number | null;
  longitud?: number | null;
}

export interface ProductoBusqueda {
  id: string;
  nombre: string;
  precioMinimo: number | null;
  sucursales: SucursalBusqueda[];
  url_imagen: string | null;
}

// Representa un producto (sea el principal o una alternativa)
export interface ProductoOpcion {
  id: string;
  nombre: string;
  url_imagen: string | null;
  sucursales: SucursalBusqueda[];
  actualizadoEn: number;
  cantidadOpcion: number;
}

// Representa un Grupo Disyuntivo en la lista (Canasta)
export interface GrupoLista {
  grupoId: string;           
  cantidad: number;          
  comprado?: boolean;        
  nombrePersonalizado?: string | null; 
  opciones: ProductoOpcion[];
}

export interface CacheBusquedaPrecios {
  query: string;
  latitud: number | null;
  longitud: number | null;
  radioBusqueda: number;
  productos: ProductoBusqueda[];
  actualizadoEn: number;
}

export type RolLista = 'owner' | 'editor' | 'viewer';

const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

const esCacheValido = (timestamp: number): boolean => {
  return Date.now() - timestamp < CACHE_TTL_MS;
};

export interface ListaSlice {
  lista: GrupoLista[];
  listaId: string | null;       
  listaRol: RolLista | null;    
  listaNombre: string | null;
  listaModificada: boolean;
  cacheBusquedaPrecios: CacheBusquedaPrecios | null;
  terminoBusqueda: string;
  timeTerminoBusqueda: number;

  // Acciones de Grupo / Producto
  agregarProducto: (
    producto: Omit<ProductoOpcion, 'actualizadoEn'>,
    targetGrupoId?: string
  ) => void;
  eliminarOpcion: (grupoId: string, productoId: string) => void;
  eliminarGrupo: (grupoId: string) => void;
  restaurarGrupo: (grupo: GrupoLista, indice: number) => void;
  actualizarCantidadGrupo: (grupoId: string, cantidad: number) => void;
  actualizarCantidadOpcion: (grupoId: string, productoId: string, cantidadOpcion: number) => void;
  actualizarNombreGrupo: (grupoId: string, nuevoNombre: string) => void; 
  setListaNombre: (nombre: string) => void;
  toggleCompradoGrupo: (grupoId: string) => void;
  limpiarLista: () => void;
  setListaActiva: (id: string | null, rol: RolLista | null, nombre: string | null) => void;
  marcarListaSincronizada: () => void;

  // Métodos de caché y búsqueda
  ultimaBusqueda: string;
  cacheResultadosBusqueda: CacheResultadosBusqueda | null;
  setUltimaBusqueda: (params: string) => void;
  guardarCacheResultadosBusqueda: (c: Omit<CacheResultadosBusqueda, 'actualizadoEn'>) => void;
  guardarCacheBusquedaPrecios: (cache: Omit<CacheBusquedaPrecios, 'actualizadoEn'>) => void;
  limpiarCacheBusquedaPrecios: () => void;
  necesitaActualizarPreciosDeLista: () => boolean;
  setTerminoBusqueda: (termino: string) => void;
}

export const createListaSlice: StateCreator<StoreState, [], [], ListaSlice> = (set, get) => ({
  lista: [],
  listaId: null,
  listaRol: null,
  listaNombre: null,
  listaModificada: false,
  cacheBusquedaPrecios: null,
  terminoBusqueda: "",
  timeTerminoBusqueda: 0,

  agregarProducto: (nuevoProd, targetGrupoId) => set((state) => {
    const ahora = Date.now();
    const prodOpcion: ProductoOpcion = { 
      ...nuevoProd, 
      cantidadOpcion: nuevoProd.cantidadOpcion ?? 1,
      actualizadoEn: ahora 
    };

    if (targetGrupoId) {
      return {
        listaModificada: true,
        lista: state.lista.map((grupo) => {
          if (grupo.grupoId !== targetGrupoId) return grupo;
          const existeProd = grupo.opciones.some((p) => p.id === nuevoProd.id);
          if (existeProd) return grupo;
          return { ...grupo, opciones: [...grupo.opciones, prodOpcion] };
        }),
      };
    }

    const grupoExistente = state.lista.find((g) => g.opciones[0]?.id === nuevoProd.id);

    if (grupoExistente) {
      return {
        listaModificada: true,
        lista: state.lista.map((g) =>
          g.grupoId === grupoExistente.grupoId
            ? { ...g, cantidad: g.cantidad + 1 }
            : g
        ),
      };
    }

    const nuevoGrupo: GrupoLista = {
      grupoId: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `grupo-${Date.now()}-${Math.random()}`,
      cantidad: 1,
      comprado: false,
      nombrePersonalizado: null, // Inicia vacío para que la función automática actúe por defecto
      opciones: [prodOpcion],
    };

    return { lista: [...state.lista, nuevoGrupo], listaModificada: true };
  }),

  eliminarOpcion: (grupoId, productoId) => set((state) => ({
    listaModificada: true,
    lista: state.lista
      .map((g) => {
        if (g.grupoId !== grupoId) return g;
        return { ...g, opciones: g.opciones.filter((p) => p.id !== productoId) };
      })
      .filter((g) => g.opciones.length > 0),
  })),

  eliminarGrupo: (grupoId) => set((state) => ({
    listaModificada: true,
    lista: state.lista.filter((g) => g.grupoId !== grupoId),
  })),

  // Para "Deshacer": vuelve a poner un grupo en su lugar. Si el grupo todavía
  // está (se quitó solo una de sus opciones), lo reemplaza por la versión
  // guardada; si no, lo inserta en la posición que tenía.
  restaurarGrupo: (grupo, indice) => set((state) => {
    const sigueEnLista = state.lista.some((g) => g.grupoId === grupo.grupoId);
    if (sigueEnLista) {
      return {
        listaModificada: true,
        lista: state.lista.map((g) => (g.grupoId === grupo.grupoId ? grupo : g)),
      };
    }
    const lista = [...state.lista];
    lista.splice(Math.min(indice, lista.length), 0, grupo);
    return { lista, listaModificada: true };
  }),

  actualizarCantidadGrupo: (grupoId, cantidad) => set((state) => ({
    listaModificada: true,
    lista: state.lista.map((g) =>
      g.grupoId === grupoId ? { ...g, cantidad: Math.max(1, cantidad) } : g
    ),
  })),

  actualizarCantidadOpcion: (grupoId, productoId, cantidadOpcion) => set((state) => ({
    listaModificada: true,
    lista: state.lista.map((grupo) => {
      if (grupo.grupoId !== grupoId) return grupo;
      return {
        ...grupo,
        opciones: grupo.opciones.map((opcion) =>
          opcion.id === productoId
            ? { ...opcion, cantidadOpcion: Math.max(1, cantidadOpcion) }
            : opcion
        ),
      };
    }),
  })),

  // --- IMPLEMENTACIÓN DE LA NUEVA ACCIÓN DE RENOMBRADO ---
  actualizarNombreGrupo: (grupoId, nuevoNombre) => set((state) => ({
    listaModificada: true,
    lista: state.lista.map((grupo) =>
      grupo.grupoId === grupoId
        ? { ...grupo, nombrePersonalizado: nuevoNombre.trim() ? nuevoNombre.trim() : null }
        : grupo
    ),
  })),
setListaNombre: (nuevoNombre) => set((state) => {
  if (state.listaId && state.listaRol !== 'owner') return state;

  const nombreLimpio = nuevoNombre.trim().slice(0, 60);
  if (!nombreLimpio) return state;
  if (nombreLimpio === state.listaNombre) return state; // sin cambios reales

  return { listaNombre: nombreLimpio, listaModificada: true };
}),

  toggleCompradoGrupo: (grupoId) => set((state) => ({
    listaModificada: true,
    lista: state.lista.map((g) =>
      g.grupoId === grupoId ? { ...g, comprado: !g.comprado } : g
    ),
  })),

  limpiarLista: () => set({ lista: [], listaId: null, listaRol: null, listaNombre: null, listaModificada: false }),

  setListaActiva: (id, rol, nombre) => set({ listaId: id, listaRol: rol, listaNombre: nombre }),

  marcarListaSincronizada: () => set({ listaModificada: false }),
  
  ultimaBusqueda: "",
  cacheResultadosBusqueda: null,

  setUltimaBusqueda: (params) => set({ ultimaBusqueda: params }),

  guardarCacheResultadosBusqueda: (c) => set({
    cacheResultadosBusqueda: { ...c, actualizadoEn: Date.now() },
  }),
  guardarCacheBusquedaPrecios: (cache) => set({
    cacheBusquedaPrecios: { ...cache, actualizadoEn: Date.now() },
  }),

  limpiarCacheBusquedaPrecios: () => set({ cacheBusquedaPrecios: null }),

  necesitaActualizarPreciosDeLista: () => {
    const { lista } = get();
    return lista.some((grupo) =>
      grupo.opciones.some((prod) => !esCacheValido(prod.actualizadoEn))
    );
  },

  setTerminoBusqueda: (termino) => set({
    terminoBusqueda: termino,
    timeTerminoBusqueda: Date.now(),
  }),
});