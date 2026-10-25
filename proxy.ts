import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { auth } from '@/app/_lib/auth';
import { evaluarAccesoAdmin } from '@/app/_lib/auth-hardening';
import {
  permiteBypassGeograficoLocal,
  paisPermitido,
} from '@/app/_lib/geo';

export async function proxy(request: NextRequest) {
  const { hostname, pathname } = request.nextUrl;
  const tienePaisInformado = request.headers.has('x-vercel-ip-country');

  const bypassLocalSinPais =
    permiteBypassGeograficoLocal(hostname) && !tienePaisInformado;

  if (
  pathname !== '/acceso-restringido' &&
  !paisPermitido(request.headers) &&
  !bypassLocalSinPais
) {
  const response = NextResponse.rewrite(
    new URL('/acceso-restringido', request.url),
  );

  response.headers.set('Cache-Control', 'private, no-store, max-age=0');
  response.headers.set('X-Robots-Tag', 'noindex, nofollow');

  return response;
}

if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    const session = await auth.api
      .getSession({ headers: request.headers })
      .catch(() => null);

    // Misma regla que adminGuard en la API (rol + sesión de menos de 12 h).
    const veredicto = evaluarAccesoAdmin(session);

    if (veredicto === 'sin-sesion' || veredicto === 'reautenticar') {
      return NextResponse.redirect(new URL('/login', request.url));
    }

    if (veredicto !== 'ok') {
      return NextResponse.redirect(new URL('/', request.url));
    }

    const respuesta = NextResponse.next();
    respuesta.headers.set('Cache-Control', 'private, no-store');

    return respuesta;
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!api(?:/|$)|_next/static|_next/image|serwist|img|favicon.ico|manifest.webmanifest|robots.txt|sitemap.xml).*)',
  ],
};