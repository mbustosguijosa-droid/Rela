import { supabaseAdmin } from "./supabase/admin";
import { logTech } from "./log";
import { fotosQueSobran } from "./fotos-viejas";

/** Nombres de los archivos que esta persona tiene en Storage. Lanza si no se puede saber. */
export async function fotosDe(admin: NonNullable<ReturnType<typeof supabaseAdmin>>, userId: string) {
  const { data, error } = await admin.storage.from("media").list(userId, { limit: 1000 });
  if (error) throw new Error(`fotos: ${error.message}`);
  return data.map((f) => f.name);
}

/**
 * Tras guardar el perfil, borra las fotos que han dejado de usarse. Hace falta la clave de servicio: con la de la persona,
 * Storage no deja listar ni borrar (002 no da permiso de lectura). Si falla, se llevará las viejas el siguiente guardado.
 */
export async function tiraFotosViejas(userId: string, antes: (string | null | undefined)[]) {
  try {
    const admin = supabaseAdmin(); if (!admin) return logTech("fotos", "falta SUPABASE_SERVICE_ROLE_KEY: la foto sustituida no se ha borrado.");
    const nombres = await fotosDe(admin, userId);
    // Se lee al final: si entretanto se ha guardado otra foto, esa es la que cuenta
    const { data, error } = await admin.from("profiles").select("avatar_url, banner_url").eq("id", userId).maybeSingle();
    if (error || !data) return logTech("fotos", error);
    const fuera = fotosQueSobran(nombres, [data.avatar_url, data.banner_url], antes);
    if (fuera.length) logTech("fotos", (await admin.storage.from("media").remove(fuera.map((n) => `${userId}/${n}`))).error);
  } catch (e) { logTech("fotos", (e as Error).message); }
}
