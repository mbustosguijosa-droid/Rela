import { NextResponse, type NextRequest } from "next/server";
import { getViewer } from "@/lib/auth";
import { datosDe } from "@/lib/cuenta";
import { dentroDelLimite } from "@/lib/limite";
import { logTech } from "@/lib/log";

export const maxDuration = 60;

/** Copia de todo lo que Rela guarda de quien tiene la sesión. No admite pedir la de nadie más. */
export async function GET(req: NextRequest) {
  const vuelve = (a: string) => NextResponse.redirect(new URL(a, req.nextUrl.origin), 303);
  const { sb, user } = await getViewer();
  if (!sb || !user) return vuelve("/entrar?next=/perfil/cuenta");
  if (!(await dentroDelLimite("datos", 5))) return vuelve("/perfil/cuenta?datos=espera");
  try {
    return new NextResponse(JSON.stringify(await datosDe(sb, user), null, 2), {
      headers: { "Content-Type": "application/json; charset=utf-8", "Content-Disposition": 'attachment; filename="rela-mis-datos.json"', "Cache-Control": "private, no-store" },
    });
  } catch (e) { logTech("descargar datos", (e as Error).message); return vuelve("/perfil/cuenta?datos=no"); }
}
