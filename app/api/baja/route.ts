import { NextResponse, type NextRequest } from "next/server";
import { leeBaja } from "@/lib/baja";
import { logTech } from "@/lib/log";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

/**
 * Baja del resumen semanal, sin iniciar sesión. Solo un POST da de baja: los antivirus y lectores que abren
 * los enlaces de un correo hacen GET, y un GET únicamente lleva a la página que pide confirmarlo.
 */
export async function POST(req: NextRequest) {
  const form = await req.formData().catch(() => null);
  // El botón del programa de correo (RFC 8058) espera una respuesta directa, sin redirecciones
  const deUnClic = form?.get("List-Unsubscribe") === "One-Click";
  const codigo = req.nextUrl.searchParams.get("t") ?? form?.get("t");
  const fin = (status: number, q: string) => deUnClic ? new NextResponse(status === 200 ? "ok" : "error", { status }) : NextResponse.redirect(new URL(`/baja?${q}`, req.nextUrl.origin), 303);
  const id = leeBaja(codigo);
  if (!id) return fin(400, "mal=1");
  const { error } = await supabaseAdmin()?.from("profiles").update({ email_digest: false }).eq("id", id) ?? { error: "falta SUPABASE_SERVICE_ROLE_KEY" };
  if (error) { logTech("baja del correo", error); return fin(503, `t=${encodeURIComponent(String(codigo))}&fallo=1`); }
  return fin(200, "hecho=1");
}

export function GET(req: NextRequest) {
  return NextResponse.redirect(new URL(`/baja?t=${encodeURIComponent(req.nextUrl.searchParams.get("t") ?? "")}`, req.nextUrl.origin));
}
