// app/api/[[...route]]/admin.ts
import { Hono, Context, Next } from 'hono';
import { auth } from '@/app/_lib/auth';
import { zValidator } from '@hono/zod-validator';
import { adminBreakdownQuerySchema, adminExitPagesQuerySchema, adminMetricsQuerySchema, adminRangeQuerySchema, adminRankingCategoriasQuerySchema } from '@/app/_lib/apiSchemas';
import { supabase, supabaseAnalytics } from '@/app/_lib/supabase';
import { evaluarAccesoAdmin } from '@/app/_lib/auth-hardening';

// 1. Middleware de Autenticación y Autorización para Admin
const adminGuard = async (c: Context, next: Next) => {
    try {
        const session = await auth.api.getSession({
            headers: c.req.raw.headers,
        });

        const veredicto = evaluarAccesoAdmin(session);

        if (veredicto === 'reautenticar') {
            // Admin con sesion de mas de 12 h (hallazgo GK-04).
            return c.json(
                { success: false, code: 'ADMIN_REAUTH_REQUIRED', error: 'Tu sesión de administrador venció. Volvé a iniciar sesión.' },
                401
            );
        }

        if (veredicto !== 'ok' || !session) {
            return c.json(
                { success: false, error: 'Acceso denegado: Se requieren privilegios de administrador' },
                403
            );
        }

        // Inyectamos el usuario administrador en el contexto por si se necesita
        c.set('adminUser', session.user);
        await next();
    } catch (error) {
        return c.json({ success: false, error: 'Error interno de validación en servidor' }, 500);
    }
};

// El limit va directo a la RPC: sin tope, ?limit=100000000 le pide a la base
// un ranking gigante. NaN o fuera de rango vuelve al default.
function limiteAcotado(valor: string | undefined): number {
    const n = Number.parseInt(valor ?? '', 10);
    if (!Number.isFinite(n) || n < 1) return 15;
    return Math.min(n, 100);
}
function rangoRpc(q: { startDate?: string; endDate?: string; region?: string }) {
    return {
        p_start_date: q.startDate ? `${q.startDate}T00:00:00Z` : null,
        p_end_date: q.endDate ? `${q.endDate}T23:59:59Z` : null,
        p_region: q.region || null,
    };
}
// 2. Definición del Router de Admin
export const adminRouter = new Hono()
    .use('/admin/*', adminGuard)
    .get(
        '/admin/metrics',
        zValidator('query', adminMetricsQuerySchema),
        async (c) => {
            const { metricName, search, field, startDate, endDate, page, limit } = c.req.valid('query');

            try {
                // Iniciamos la consulta a la tabla analytics_events de la Base 2
                let query = supabaseAnalytics
                .from('analytics_events')
                .select('*', { count: 'exact' });

                // 1. Filtro por tipo de métrica / event_name (ej: 'page_view')
                if (metricName) {
                    query = query.eq('event_name', metricName);
                }

                // 2. Filtro de búsqueda dinámica
                if (search && search.trim() !== '') {
                    if (field === 'region') {
                        query = query.ilike('region', `%${search}%`);
                    } else if (field === 'user_id') {
                        query = query.eq('user_id', search);
                    } else if (field === 'path') {
                        // Buscamos dentro del JSONB metadata->>path
                        query = query.ilike('metadata->>path', `%${search}%`);
                    } else {
                        // Búsqueda general por aproximación en event_name o region.
                        // .or() recibe un string con la sintaxis de filtros de
                        // PostgREST: una coma o un paréntesis en "search" agrega
                        // condiciones nuevas (ej: "x,user_id.eq.<id>"). Se sacan
                        // los caracteres de control de esa sintaxis.
                        const termino = search.replace(/[,()"\\:]/g, ' ').trim();
                        query = query.or(`event_name.ilike.%${termino}%,region.ilike.%${termino}%`);
                    }
                }
                // 3. Filtro por rango de fechas (startDate y endDate)
                if (startDate) {
                    query = query.gte('created_at', `${startDate}T00:00:00Z`);
                }
                if (endDate) {
                    query = query.lte('created_at', `${endDate}T23:59:59Z`);
                }

                // 3. Paginación y orden (lo más reciente primero)
                const from = (page - 1) * limit;
                const to = from + limit - 1;

                query = query
                    .order('created_at', { ascending: false })
                    .range(from, to);

                const { data, count, error } = await query;

                if (error) {
                    console.error('[ADMIN METRICS ERROR - DETALLE]:', error);
                    return c.json({ 
                        success: false, 
                        error: `Error Base 2 (Analíticas): ${error.message} (Code: ${error.code})` 
                    }, 500);
                }

                return c.json({
                    success: true,
                    data: data || [],
                    pagination: {
                        page,
                        limit,
                        totalItems: count || 0,
                        totalPages: count ? Math.ceil(count / limit) : 0,
                    },
                });

            } catch (err) {
                console.error('[ADMIN METRICS EXCEPTION]', err);
                return c.json({ success: false, error: 'Error interno del servidor al procesar métricas' }, 500);
            }
        }
    
    )
    .get(
        '/admin/metrics/ranking-productos',
        async (c) => {
            try {
                // 1. Extraer los parámetros de filtro de la URL
                const startDate = c.req.query('startDate');
                const endDate = c.req.query('endDate');
                const region = c.req.query('region');
                const province = c.req.query('province');
                const city = c.req.query('city');
                const dayOfWeek = c.req.query('dayOfWeek'); // '0' a '6'
                const limit = limiteAcotado(c.req.query('limit'));

                // 2. Ejecutar la función RPC en la Base de Datos 2 (Analíticas)
                const { data: rankingData, error: rpcError } = await supabaseAnalytics.rpc('get_top_compared_eans', {
                    p_start_date: startDate ? `${startDate}T00:00:00Z` : null,
                    p_end_date: endDate ? `${endDate}T23:59:59Z` : null,
                    p_region: region || null,
                    p_province: province || null,
                    p_city: city || null,
                    p_day_of_week: dayOfWeek !== undefined && dayOfWeek !== '' ? parseInt(dayOfWeek, 10) : null,
                    p_limit: limit,
                });

                if (rpcError) {
                    console.error('[RANKING RPC ERROR]', rpcError);
                    return c.json({ success: false, error: 'Error al obtener el ranking de analíticas' }, 500);
                }

                if (!rankingData || rankingData.length === 0) {
                    return c.json({
                        success: true,
                        filters: { startDate, endDate, region, province, city, dayOfWeek },
                        ranking: []
                    });
                }

                // 3. Extraer los EANs que devuelve la Base 2
                const eans = rankingData.map((item: any) => item.ean);

                // 4. Consultar la Base 1 usando el esquema real de tu tabla "productos"
                const { data: productosData, error: prodError } = await supabase
                    .from('productos')
                    .select('id_producto, productos_descripcion, productos_marca')
                    .in('id_producto', eans);

                if (prodError) {
                    console.error('[PRODUCTS FETCH ERROR - DETALLE]:', prodError);
                    return c.json({ 
                        success: false, 
                        error: `Error Base 1: ${prodError.message} (Code: ${prodError.code})` 
                    }, 500);
                }

                // Crear un mapa temporal usando id_producto para un rápido acceso
                const productoMap = new Map();
                productosData?.forEach((p: any) => {
                    productoMap.set(p.id_producto, { 
                        nombre: p.productos_descripcion, 
                        marca: p.productos_marca 
                    });
                });

                // 5. Unir los resultados del conteo (Base 2) con el catálogo real (Base 1)
                const enrichedRanking = rankingData.map((item: any) => {
                    const prodInfo = productoMap.get(item.ean) || { 
                        nombre: 'Producto no encontrado en catálogo', 
                        marca: 'Desconocida' 
                    };
                    return {
                        ean: item.ean,
                        productName: prodInfo.nombre,
                        brand: prodInfo.marca?.trim() || 'Sin marca',
                        comparisonCount: Number(item.comparison_count),
                    };
                });

                return c.json({
                    success: true,
                    filters: {
                        startDate: startDate || 'Histórico completo',
                        endDate: endDate || 'Actualidad',
                        region: region || 'Todas',
                        province: province || 'Todas',
                        city: city || 'Todas',
                        dayOfWeek: dayOfWeek !== undefined ? dayOfWeek : 'Todos',
                    },
                    ranking: enrichedRanking,
                });

            } catch (err) {
                console.error('[ADMIN RANKING EXCEPTION]', err);
                return c.json({ success: false, error: 'Error interno del servidor al procesar el ranking' }, 500);
            }
        }
    )
    .get(
        '/admin/metrics/ranking-producto-busqueda',
        async (c) => {
            try {
                const keyword = c.req.query('keyword');
                const startDate = c.req.query('startDate');
                const endDate = c.req.query('endDate');
                const region = c.req.query('region');
                const province = c.req.query('province');
                const city = c.req.query('city');
                const dayOfWeek = c.req.query('dayOfWeek');
                const limit = limiteAcotado(c.req.query('limit'));

                if (!keyword || keyword.trim() === '') {
                    return c.json({ 
                        success: false, 
                        error: 'Se requiere una palabra clave para realizar la búsqueda analítica' 
                    }, 400);
                }

                // 1. Buscar en la Base 1 los productos que coinciden con la palabra clave
                const { data: matchedProds, error: searchError } = await supabase
                    .from('productos')
                    .select('id_producto, productos_descripcion, productos_marca')
                    .ilike('productos_descripcion', `%${keyword.trim()}%`);

                if (searchError) {
                    console.error('[BUSQUEDA PROD ERROR]', searchError);
                    return c.json({ success: false, error: 'Error al buscar productos en la Base 1' }, 500);
                }

                if (!matchedProds || matchedProds.length === 0) {
                    return c.json({
                        success: true,
                        keyword: keyword.trim(),
                        ranking: []
                    });
                }

                const targetEans = matchedProds.map((p: any) => p.id_producto);
                const productoMap = new Map();
                matchedProds.forEach((p: any) => {
                    productoMap.set(p.id_producto, { 
                        nombre: p.productos_descripcion, 
                        marca: p.productos_marca 
                    });
                });

                // 2. Traer el ranking general de la Base 2 y filtrar solo los EANs coincidentes
                const { data: rankingData, error: rpcError } = await supabaseAnalytics.rpc('get_top_compared_eans', {
                    p_start_date: startDate ? `${startDate}T00:00:00Z` : null,
                    p_end_date: endDate ? `${endDate}T23:59:59Z` : null,
                    p_region: region || null,
                    p_province: province || null,
                    p_city: city || null,
                    p_day_of_week: dayOfWeek !== undefined && dayOfWeek !== '' ? parseInt(dayOfWeek, 10) : null,
                    p_limit: 100,
                });

                if (rpcError) {
                    console.error('[RANKING RPC ERROR]', rpcError);
                    return c.json({ success: false, error: 'Error al consultar métricas en la Base 2' }, 500);
                }

                const filteredRanking = (rankingData || []).filter((item: any) => targetEans.includes(item.ean));

                // 3. Unir resultados con los datos comerciales de la Base 1
                const enrichedRanking = filteredRanking.slice(0, limit).map((item: any) => {
                    const prodInfo = productoMap.get(item.ean);
                    return {
                        ean: item.ean,
                        productName: prodInfo.nombre,
                        brand: prodInfo.marca?.trim() || 'Sin marca',
                        comparisonCount: Number(item.comparison_count),
                    };
                });

                return c.json({
                    success: true,
                    keyword: keyword.trim(),
                    totalCoincidenciasCatalogo: targetEans.length,
                    ranking: enrichedRanking,
                });

            } catch (err) {
                console.error('[ADMIN BUSQUEDA EXCEPTION]', err);
                return c.json({ success: false, error: 'Error interno al procesar la búsqueda analítica' }, 500);
            }
        }
    )
    .get(
        '/admin/metrics/chart-summary',
        async (c) => {
            try {
                const metricName = c.req.query('metricName');
                const search = c.req.query('search');
                const field = c.req.query('field');
                const startDate = c.req.query('startDate');
                const endDate = c.req.query('endDate');

                const { data, error } = await supabaseAnalytics.rpc('get_analytics_timeline_summary', {
                    p_metric_name: metricName || null,
                    p_search: search || null,
                    p_field: field || null,
                    p_start_date: startDate ? `${startDate}T00:00:00Z` : null,
                    p_end_date: endDate ? `${endDate}T23:59:59Z` : null,
                });

                if (error) {
                    console.error('[CHART SUMMARY RPC ERROR]:', error);
                    return c.json({ success: false, error: 'Error al obtener resumen temporal para el gráfico' }, 500);
                }

                return c.json({
                    success: true,
                    timeline: data || [],
                });

            } catch (err) {
                console.error('[ADMIN CHART SUMMARY EXCEPTION]', err);
                return c.json({ success: false, error: 'Error interno al procesar el resumen del gráfico' }, 500);
            }
        }
    )
    // --- NUEVAS RUTAS DE SOPORTE PARA ADMINISTRADOR ---
    .get(
        '/admin/support-messages',
        async (c) => {
            try {
                const search = c.req.query('search');
                const category = c.req.query('category');
                const status = c.req.query('status');
                const email = c.req.query('email');
                const region = c.req.query('region');
                const startDate = c.req.query('startDate');
                const endDate = c.req.query('endDate');

                let query = supabaseAnalytics
                    .from('support_messages')
                    .select('*', { count: 'exact' })
                    .order('created_at', { ascending: false });

                if (search && search.trim() !== '') {
                    query = query.ilike('message', `%${search.trim()}%`);
                }
                if (category && category !== 'all') {
                    query = query.eq('subject_category', category);
                }
                if (status && status !== 'all') {
                    query = query.eq('status', status);
                }
                if (email && email.trim() !== '') {
                    query = query.ilike('user_email', `%${email.trim()}%`);
                }
                if (region && region !== 'all') {
                    query = query.eq('region', region);
                }
                if (startDate) {
                    query = query.gte('created_at', `${startDate}T00:00:00Z`);
                }
                if (endDate) {
                    query = query.lte('created_at', `${endDate}T23:59:59Z`);
                }

                const { data, error, count } = await query;

                if (error) {
                    console.error('[ADMIN SUPPORT MESSAGES ERROR]:', error);
                    return c.json({ success: false, error: error.message }, 500);
                }

                return c.json({
                    success: true,
                    messages: data || [],
                    total: count || 0,
                });
            } catch (err) {
                console.error('[ADMIN SUPPORT MESSAGES EXCEPTION]', err);
                return c.json({ success: false, error: 'Error interno al listar mensajes de soporte' }, 500);
            }
        }
    )
    .patch(
        '/admin/support-messages/:id/status',
        async (c) => {
            try {
                const id = c.req.param('id');
                const body = await c.req.json();
                const { status } = body;

                if (!['pending', 'read', 'resolved'].includes(status)) {
                    return c.json({ success: false, error: 'Estado inválido' }, 400);
                }

                const { data, error } = await supabaseAnalytics
                    .from('support_messages')
                    .update({ status })
                    .eq('id', id)
                    .select()
                    .single();

                if (error) {
                    console.error('[ADMIN SUPPORT STATUS ERROR]:', error);
                    return c.json({ success: false, error: error.message }, 500);
                }

                return c.json({
                    success: true,
                    message: data,
                });
            } catch (err) {
                console.error('[ADMIN SUPPORT STATUS EXCEPTION]', err);
                return c.json({ success: false, error: 'Error interno al actualizar estado del mensaje' }, 500);
            }
        }
    )
    // --- NUEVAS RUTAS DE GESTIÓN DE BACKUPS ---
    .get(
        '/admin/backups',
        async (c) => {
            try {
                // Listamos los archivos del bucket 'backups' en la Base 2 (Analíticas)
                const { data, error } = await supabaseAnalytics.storage
                    .from('backups')
                    .list('', {
                        limit: 100,
                        sortBy: { column: 'created_at', order: 'desc' }
                    });

                if (error) {
                    console.error('[ADMIN BACKUPS LIST ERROR]:', error);
                    return c.json({ success: false, error: error.message }, 400);
                }

                return c.json({
                    success: true,
                    backups: data || [],
                });
            } catch (err) {
                console.error('[ADMIN BACKUPS LIST EXCEPTION]', err);
                return c.json({ success: false, error: 'Error interno al listar los respaldos' }, 500);
            }
        }
    )
    .get(
        '/admin/backups/download',
        async (c) => {
            const filename = c.req.query('filename');
            if (!filename) {
                return c.json({ success: false, error: 'Falta el nombre del archivo' }, 400);
            }

            // Endurecimiento: el filename va directo a createSignedUrl(). Aunque
            // la ruta ya es admin-only, no dejamos que el parametro se escape del
            // bucket con "..", separadores absolutos o bytes de control. Solo
            // nombres planos: letras, numeros, punto, guion, guion bajo.
            const nombreSeguro = /^[A-Za-z0-9._-]+$/.test(filename) && !filename.includes('..');
            if (!nombreSeguro) {
                return c.json({ success: false, error: 'Nombre de archivo inválido' }, 400);
            }

            try {
                // Generar un link firmado válido por 60 segundos para descargar de forma segura
                const { data, error } = await supabaseAnalytics.storage
                    .from('backups')
                    .createSignedUrl(filename, 60);

                if (error) {
                    console.error('[ADMIN BACKUPS SIGN URL ERROR]:', error);
                    return c.json({ success: false, error: error.message }, 400);
                }

                return c.json({
                    success: true,
                    downloadUrl: data.signedUrl,
                });
            } catch (err) {
                console.error('[ADMIN BACKUPS SIGN URL EXCEPTION]', err);
                return c.json({ success: false, error: 'Error interno al generar enlace de descarga' }, 500);
            }
        }
    )
        .get('/admin/metrics/overview', zValidator('query', adminRangeQuerySchema), async (c) => {
        try {
            const { data, error } = await supabaseAnalytics.rpc('get_analytics_overview', rangoRpc(c.req.valid('query')));
            if (error) {
                console.error('[ADMIN OVERVIEW RPC ERROR]', error);
                return c.json({ success: false, error: 'Error al obtener el resumen de métricas' }, 500);
            }
            return c.json({ success: true, overview: data?.[0] ?? null });
        } catch (err) {
            console.error('[ADMIN OVERVIEW EXCEPTION]', err);
            return c.json({ success: false, error: 'Error interno al procesar el resumen' }, 500);
        }
    })
    .get('/admin/metrics/breakdown', zValidator('query', adminBreakdownQuerySchema), async (c) => {
        try {
            const { dimension, limit, ...rango } = c.req.valid('query');
            const { data, error } = await supabaseAnalytics.rpc('get_analytics_breakdown', {
                p_dimension: dimension,
                p_limit: limit,
                ...rangoRpc(rango),
            });
            if (error) {
                console.error('[ADMIN BREAKDOWN RPC ERROR]', error);
                return c.json({ success: false, error: 'Error al obtener el desglose de métricas' }, 500);
            }
            return c.json({ success: true, breakdown: data ?? [] });
        } catch (err) {
            console.error('[ADMIN BREAKDOWN EXCEPTION]', err);
            return c.json({ success: false, error: 'Error interno al procesar el desglose' }, 500);
        }
    })
    .get('/admin/metrics/exit-pages', zValidator('query', adminExitPagesQuerySchema), async (c) => {
        try {
            const { limit, ...rango } = c.req.valid('query');
            const { data, error } = await supabaseAnalytics.rpc('get_analytics_exit_pages', {
                p_limit: limit,
                ...rangoRpc(rango),
            });
            if (error) {
                console.error('[ADMIN EXIT PAGES RPC ERROR]', error);
                return c.json({ success: false, error: 'Error al obtener las páginas de salida' }, 500);
            }
            return c.json({ success: true, exitPages: data ?? [] });
        } catch (err) {
            console.error('[ADMIN EXIT PAGES EXCEPTION]', err);
            return c.json({ success: false, error: 'Error interno al procesar las páginas de salida' }, 500);
        }
    })
    .get('/admin/metrics/ranking-categorias', zValidator('query', adminRankingCategoriasQuerySchema), async (c) => {
        try {
            const q = c.req.valid('query');

            // 1. Top amplio de EANs comparados, con los filtros de locación (Base 2)
            const { data: top, error: rpcError } = await supabaseAnalytics.rpc('get_top_compared_eans', {
                ...rangoRpc(q),
                p_province: q.province || null,
                p_city: q.city || null,
                p_day_of_week: q.dayOfWeek !== undefined ? Number(q.dayOfWeek) : null,
                p_limit: 1000,
            });

            if (rpcError) {
                console.error('[RANKING CATEGORIAS RPC ERROR]', rpcError);
                return c.json({ success: false, error: 'Error al obtener las comparaciones' }, 500);
            }
            if (!top || top.length === 0) {
                return c.json({ success: true, nivel: q.nivel, categorias: [] });
            }

            // 2. Cruce con la clasificación del catálogo (Base 1)
            const items = top.map((r: any) => ({ ean: r.ean, count: Number(r.comparison_count) }));
            const { data: rows, error: catError } = await supabase.rpc('get_productos_por_categoria', {
                p_items: items,
                p_nivel: q.nivel,
                p_top_categorias: q.limit,
                p_top_productos: q.topProductos,
            });

            if (catError) {
                console.error('[RANKING CATEGORIAS ERROR]', catError);
                return c.json({ success: false, error: `Error Base 1: ${catError.message}` }, 500);
            }

            // 3. Agrupar filas (ya vienen ordenadas) en categoría -> productos
            const categorias: any[] = [];
            const indice = new Map<string, number>();
            for (const r of (rows ?? []) as any[]) {
                const key = String(r.categoria_id ?? 'sin-clasificar');
                let i = indice.get(key);
                if (i === undefined) {
                    i = categorias.push({
                        categoriaId: r.categoria_id,
                        categoria: r.categoria,
                        total: Number(r.total_categoria),
                        productos: [],
                    }) - 1;
                    indice.set(key, i);
                }
                categorias[i].productos.push({
                    ean: r.ean,
                    productName: r.producto ?? 'Producto no encontrado en catálogo',
                    brand: r.marca?.trim() || 'Sin marca',
                    comparisonCount: Number(r.comparaciones),
                });
            }

            return c.json({ success: true, nivel: q.nivel, categorias });
        } catch (err) {
            console.error('[ADMIN RANKING CATEGORIAS EXCEPTION]', err);
            return c.json({ success: false, error: 'Error interno al procesar el ranking por categoría' }, 500);
        }
    })
    .get(
        '/admin/metrics/operations',
        async (c) => {
            try {
                const action = c.req.query('action'); // 'create' | 'update' | 'delete'
                const entity = c.req.query('entity'); // 'lista' | 'miembro_lista' | 'direccion' | 'cuenta'
                const startDate = c.req.query('startDate');
                const endDate = c.req.query('endDate');
                const page = Number(c.req.query('page') || '1');
                const limit = limiteAcotado(c.req.query('limit'));

                // Consultamos sobre la tabla de analíticas filtrando el evento reservado 'operation'
                let query = supabaseAnalytics
                    .from('analytics_events')
                    .select('*', { count: 'exact' })
                    .eq('event_name', 'operation');

                // 1. Filtrar por acción específica si viene en el query
                if (action && ['create', 'update', 'delete'].includes(action)) {
                    query = query.eq('metadata->>action', action);
                }

                // 2. Filtrar por entidad específica si viene en el query
                if (entity && ['lista', 'miembro_lista', 'direccion', 'cuenta'].includes(entity)) {
                    query = query.eq('metadata->>entity', entity);
                }

                // 3. Filtros por rango de fechas
                if (startDate) {
                    query = query.gte('created_at', `${startDate}T00:00:00Z`);
                }
                if (endDate) {
                    query = query.lte('created_at', `${endDate}T23:59:59Z`);
                }

                // 4. Paginación y orden cronológico inverso
                const from = (page - 1) * limit;
                const to = from + limit - 1;

                query = query
                    .order('created_at', { ascending: false })
                    .range(from, to);

                const { data, count, error } = await query;

                if (error) {
                    console.error('[ADMIN OPERATIONS ERROR]:', error);
                    return c.json({ success: false, error: error.message }, 500);
                }

                return c.json({
                    success: true,
                    operations: data || [],
                    pagination: {
                        page,
                        limit,
                        totalItems: count || 0,
                        totalPages: count ? Math.ceil(count / limit) : 0,
                    },
                });

            } catch (err) {
                console.error('[ADMIN OPERATIONS EXCEPTION]', err);
                return c.json({ success: false, error: 'Error interno al procesar las operaciones analíticas' }, 500);
            }
        }
    );