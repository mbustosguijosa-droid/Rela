import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { notifText, pushConfigured, sendPush } from "@/lib/push";

export const dynamic = "force-dynamic";

const same = (a: string, b: string) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };

/**
 * Supabase → Database Webhooks → al insertar en `notifications`, llama aquí (POST)
 * con la cabecera `x-webhook-secret: <NOTIFY_WEBHOOK_SECRET>`. Manda el aviso al móvil de quien lo recibe.
 */
export async function POST(req: NextRequest) {
  const secret = process.env.NOTIFY_WEBHOOK_SECRET;
  if (!secret || !same(req.headers.get("x-webhook-secret") ?? "", secret)) return NextResponse.json({ error: "no" }, { status: 401 });
  if (!pushConfigured()) return NextResponse.json({ ok: true, skipped: "push sin configurar" });
  const admin = supabaseAdmin();
  if (!admin) return NextResponse.json({ error: "falta SUPABASE_SERVICE_ROLE_KEY" }, { status: 503 });
  const body = await req.json().catch(() => null) as { type?: string; table?: string; record?: Record<string, unknown> } | null;
  const r = body?.record;
  if (body?.type !== "INSERT" || body.table !== "notifications" || !r || typeof r.user_id !== "string") return NextResponse.json({ ok: true, skipped: "no es un aviso nuevo" });
  // Nadie recibe un aviso al móvil por algo que hizo él mismo (salvo los del sistema: descubrimientos y apuestas)
  if (r.actor_id === r.user_id && !["early", "bet_won", "bet_lost"].includes(String(r.kind))) return NextResponse.json({ ok: true, skipped: "propio" });
  const msg = await notifText(admin, { user_id: r.user_id, actor_id: (r.actor_id as string) ?? null, kind: String(r.kind), release_id: (r.release_id as number) ?? null, detail: (r.detail as string) ?? null });
  if (!msg) return NextResponse.json({ ok: true, skipped: "tipo desconocido" });
  const sent = await sendPush(admin, r.user_id, msg);
  return NextResponse.json({ ok: true, sent });
}
