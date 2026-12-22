"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createClub } from "@/app/actions";
import { useT } from "./I18n";
import { intenta } from "./alMomento";

export function CreateClub() {
  const { t } = useT(); const router = useRouter();
  const [name, setName] = useState(""); const [desc, setDesc] = useState("");
  const [err, setErr] = useState<string | null>(null); const [pending, start] = useTransition();
  return (
    <form className="passport-form" onSubmit={(e) => { e.preventDefault(); start(async () => { const r = await intenta(createClub(name, desc), t.errors.offline); if (r.ok) router.push(`/club/${r.slug}`); else setErr(r.error); }); }}>
      <label><span>{t.clubs.name}</span><input required minLength={3} maxLength={50} value={name} onChange={(e) => setName(e.target.value)} placeholder={t.clubs.namePh} /></label>
      <label className="wide"><span>{t.clubs.desc}</span><input maxLength={200} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder={t.clubs.descPh} /></label>
      <button className="btn primary" disabled={pending}>{pending ? t.clubs.creating : t.clubs.create}</button>
      {err && <p className="bet-err" role="alert">{err}</p>}
    </form>
  );
}
