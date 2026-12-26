import { logTech } from "@/lib/log";
import { NextResponse, type NextRequest } from "next/server";
import { rutaSegura } from "@/lib/rutas";
import { supabaseServer } from "@/lib/supabase/server";

// Supabase vuelve aquí tras entrar con Google o con el enlace del email.
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = rutaSegura(searchParams.get("next"));
  const sb = await supabaseServer();
  const fail = (msg: string) => { logTech("entrar", msg); return NextResponse.redirect(`${origin}/entrar?error=1&msg=${encodeURIComponent(msg)}`); };
  if (!sb) return fail("Faltan las variables de Supabase en Vercel.");
  if (!code) return fail(searchParams.get("error_description") || "No ha llegado el código de inicio de sesión.");
  const { data, error } = await sb.auth.exchangeCodeForSession(code);
  if (error || !data.user) return fail(error?.message || "No se pudo completar el inicio de sesión.");
  const { data: profile } = await sb.from("profiles").select("handle").eq("id", data.user.id).maybeSingle();
  if (!profile || profile.handle.startsWith("user_")) return NextResponse.redirect(`${origin}/perfil/editar?nuevo=1${next === "/" ? "" : `&next=${encodeURIComponent(next)}`}`);
  return NextResponse.redirect(`${origin}${next}`);
}
