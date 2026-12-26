import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { supabaseEnv } from "@/lib/supabase/env";
import { rutaRota, vueltaDeSupabase } from "@/lib/rutas";

// Mantiene viva la sesión de Supabase en cada visita.
export async function proxy(request: NextRequest) {
  const url = request.nextUrl;
  // Una dirección mal escrita es una página que no existe, no una avería
  if (rutaRota(url.pathname)) return NextResponse.rewrite(new URL("/no-existe", request.url));
  // Si Supabase nos devuelve a una página que no es /auth/callback (pasa cuando la dirección
  // no está en "Redirect URLs"), reconducimos el código de inicio de sesión al sitio correcto.
  const vuelta = vueltaDeSupabase(url.pathname, url.searchParams);
  if (vuelta) {
    const to = url.clone(); to.search = "";
    if ("codigo" in vuelta) { to.pathname = "/auth/callback"; to.searchParams.set("code", vuelta.codigo); to.searchParams.set("next", url.pathname); }
    else { to.pathname = "/entrar"; to.searchParams.set("error", "1"); to.searchParams.set("msg", vuelta.error); }
    return NextResponse.redirect(to);
  }
  let response = NextResponse.next({ request });
  const env = supabaseEnv();
  if (!env) return response;
  const supabase = createServerClient(env.url, env.key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  // Solo refresca la sesión si el token ha caducado; si no, no sale a internet
  await supabase.auth.getClaims();
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api/img|api/preview|api/og|api/stripe|api/cron|api/notify|models/|manifest.webmanifest|sw.js|.*\\.(?:svg|png|jpg|jpeg|gif|webp|glb|mp3|ico|woff2?)$).*)"],
};
