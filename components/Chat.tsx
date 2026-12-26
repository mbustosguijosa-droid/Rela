"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { markRead, report, sendMessage, toggleBlock } from "@/app/actions";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { Msg, Peer } from "@/lib/messages";
import { Avatar } from "./Avatar";
import { useT } from "./I18n";
import { aviso } from "./Avisos";
import { intenta } from "./alMomento";

export function Chat({ me, peer, initial, initiallyBlocked }: { me: Peer; peer: Peer; initial: Msg[]; initiallyBlocked: boolean }) {
  const { t, locale } = useT();
  const [msgs, setMsgs] = useState<Msg[]>(initial);
  const [text, setText] = useState("");
  const [blocked, setBlocked] = useState(initiallyBlocked);
  const [saliendo, setSaliendo] = useState<{ k: number; body: string }[]>([]); // los mensajes se ven al momento, antes de que conteste el servidor
  const cola = useRef(Promise.resolve()), serie = useRef(0); // salen de uno en uno y en orden, aunque escribas varios seguidos
  const devuelto = useRef(""); // lo que ha vuelto a la caja sin enviarse
  const vistos = useRef(new Set<Msg["id"]>()), llegados = useRef(new Set<number>()); // mensajes ya en la lista, y envíos que el repaso ya ha visto en el servidor
  const [, start] = useTransition();
  const end = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const flash = aviso;
  const add = (list: Msg[]) => setMsgs((cur) => {
    const ids = new Set(cur.map((m) => m.id));
    const merged = [...cur, ...list.filter((m) => !ids.has(m.id))];
    return merged.sort((a, b) => a.created_at.localeCompare(b.created_at));
  });

  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [msgs.length, saliendo.length]);

  useEffect(() => { vistos.current = new Set(msgs.map((m) => m.id)); }, [msgs]);

  // Mensajes nuevos: en tiempo real si está activado y, por si acaso, cada 8 s
  useEffect(() => {
    const sb = supabaseBrowser(); if (!sb) return;
    const fetchNew = async () => {
      const last = msgs.at(-1)?.created_at ?? "1970-01-01";
      const { data } = await sb.from("messages").select("*")
        .or(`and(sender_id.eq.${me.id},recipient_id.eq.${peer.id}),and(sender_id.eq.${peer.id},recipient_id.eq.${me.id})`)
        .gt("created_at", last).order("created_at");
      if (data?.length) {
        // Si este repaso trae un mensaje tuyo que aún figura como «enviando», no se ve dos veces
        const mios = (data as Msg[]).filter((m) => m.sender_id === me.id && !vistos.current.has(m.id)).map((m) => m.body);
        if (mios.length) setSaliendo((s) => { const quedan = [...mios]; return s.filter((x) => { const i = quedan.indexOf(x.body); if (i < 0) return true; quedan.splice(i, 1); llegados.current.add(x.k); return false; }); });
        add(data as Msg[]); if ((data as Msg[]).some((m) => m.sender_id === peer.id)) markRead(peer.id); }
    };
    const channel = sb.channel(`dm-${me.id}-${peer.id}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `recipient_id=eq.${me.id}` }, (p) => {
        const m = p.new as Msg; if (m.sender_id === peer.id) { add([m]); markRead(peer.id); }
      })
      .subscribe();
    const iv = setInterval(fetchNew, 8000);
    return () => { clearInterval(iv); sb.removeChannel(channel); };
  }, [me.id, peer.id, msgs]);

  function send(e: React.FormEvent) {
    e.preventDefault();
    const body = text.trim(); if (!body) return;
    const k = ++serie.current;
    setSaliendo((s) => [...s, { k, body }]); setText(""); devuelto.current = "";
    cola.current = cola.current.then(async () => {
      const r = await intenta(sendMessage(peer.id, body), t.errors.offline);
      setSaliendo((s) => s.filter((x) => x.k !== k));
      if (r.ok) { add([r.message]); return; }
      if (llegados.current.has(k)) return; // se cortó la respuesta, pero el mensaje sí llegó
      // Si no sale, el texto vuelve a la caja, delante de lo que ya estés escribiendo; si fallan varios, en el orden en que los mandaste
      const antes = devuelto.current, ahora = antes ? `${antes} ${body}` : body;
      devuelto.current = ahora;
      setText((x) => (antes && x.startsWith(antes) ? ahora + x.slice(antes.length) : x ? `${body} ${x}` : body));
      flash(r.error, { fallo: true });
    });
  }

  const fmt = (iso: string) => new Date(iso).toLocaleString(locale, { hour: "2-digit", minute: "2-digit", day: "numeric", month: "short" });
  const lastMine = [...msgs].reverse().find((m) => m.sender_id === me.id);

  return (
    <div className="chat">
      <div className="chat-tools">
        <button className="linkbtn" style={{ color: "var(--muted)" }} onClick={() => start(async () => { const r = await intenta(toggleBlock(peer.id, !blocked), t.errors.offline); if (r.ok) { setBlocked(!blocked); flash(blocked ? t.dm.unblockedToast : t.dm.blockedToast); router.refresh(); } else flash(r.error, { fallo: true }); })}>{blocked ? t.dm.unblock : t.dm.block}</button>
        <button className="linkbtn" style={{ color: "var(--muted)" }} onClick={() => start(async () => { const r = await intenta(report("conversation", peer.id), t.errors.offline); flash(r.ok ? t.dm.reported : r.error, { fallo: !r.ok }); })}>{t.dm.report}</button>
      </div>
      {blocked && <p className="notice">{t.dm.blocked}</p>}
      <div className="chat-list" aria-live="polite">
        {msgs.length === 0 && <p className="empty">{t.dm.newChat(peer.name || peer.handle)}</p>}
        {msgs.map((m, i) => {
          const mine = m.sender_id === me.id;
          const showAv = !mine && (i === 0 || msgs[i - 1].sender_id !== m.sender_id);
          return (
            <div key={m.id} className={`bubble-row ${mine ? "mine" : ""}`}>
              {!mine && <span className="bubble-av">{showAv && <Avatar p={peer} size={28} />}</span>}
              <div className="bubble" title={fmt(m.created_at)}>{m.body}<span className="bubble-time">{fmt(m.created_at)}</span></div>
            </div>
          );
        })}
        {lastMine?.read_at && msgs.at(-1)?.id === lastMine.id && <div className="seen">{t.dm.seen}</div>}
        {saliendo.map((s) => <div key={s.k} className="bubble-row mine saliendo"><div className="bubble">{s.body}<span className="bubble-time">{t.dm.sending}</span></div></div>)}
        <div ref={end} className="chat-end" />
      </div>
      <form className="chat-form" onSubmit={send}>
        <Avatar p={me} size={34} />
        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} placeholder={t.dm.placeholder(peer.name || peer.handle)} aria-label={t.dm.sendMessage} />
        <button className="btn primary sm" disabled={!text.trim()}>{t.dm.send}</button>
      </form>
    </div>
  );
}
