import { createHmac, randomBytes } from "node:crypto";
import { headers } from "next/headers";
import { getViewer } from "./auth";
import { memoria } from "./limite-memoria";
import { clavesDeFirma } from "./firma";
import { logTech } from "./log";
import { supabaseAdmin } from "./supabase/admin";

const deEsteServidor = randomBytes(32).toString("hex"); // sin ninguna clave configurada, la huella solo vale en esta máquina
let avisado = false; // una línea en el registro, no una por búsqueda

/**
 * ¿Puede seguir? Cuenta las peticiones de una persona (o de una conexión, si no ha entrado) y dice que no a partir de `max`.
 * Lo que se guarda es una huella con caducidad: nunca la IP. Si la base de datos falla o falta 018_cuenta.sql,
 * cuenta en la memoria de este servidor: un fallo nuestro no deja a nadie sin buscar.
 */
export async function dentroDelLimite(que: "buscar" | "quiz" | "datos" | "sobre", max = 30, segundos = 60): Promise<boolean> {
  const [{ user }, h] = await Promise.all([getViewer(), headers()]);
  // En Vercel estas cabeceras las pone la plataforma, no quien visita
  const quien = user ? `persona:${user.id}` : `ip:${h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0].trim() ?? ""}`;
  const clave = createHmac("sha256", clavesDeFirma()[0] ?? deEsteServidor).update(`limite:${que}:${quien}`).digest("base64url");
  const admin = supabaseAdmin();
  if (admin) {
    const { data, error } = await admin.rpc("consume_limite", { p_clave: clave, p_max: max, p_segundos: segundos });
    if (!error && typeof data === "boolean") return data;
    if (!avisado) { avisado = true; logTech("límite de peticiones (cuenta en memoria; ¿falta ejecutar supabase/018_cuenta.sql?)", error); }
  }
  return memoria(clave, max, segundos);
}
