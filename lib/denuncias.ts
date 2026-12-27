/** Lo que se puede denunciar. */
export type Denunciable = "review" | "reply" | "profile" | "conversation" | "club_message" | "sobre";

/** Lo que además se puede ocultar, y en qué tabla está. */
export const TABLA_OCULTABLE: Partial<Record<Denunciable, string>> = { review: "reviews", reply: "replies", club_message: "club_messages", sobre: "sobre_textos" };

/**
 * ¿Se le ofrece a esta persona denunciar este mensaje de club? La columna `hidden` llega con 016_denuncias_clubes.sql:
 * si no viene, la base de datos todavía no admite estas denuncias y no se enseña un botón que fallaría.
 */
export const puedeDenunciar = (m: { user_id: string; hidden?: boolean }, yo: string | null) => !!yo && typeof m.hidden === "boolean" && !m.hidden && m.user_id !== yo;
