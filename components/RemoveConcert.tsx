"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteConcert } from "@/app/actions";

export function RemoveConcert({ id, label }: { id: string; label: string }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  return <button type="button" className="stamp-x" aria-label={label} title={label} disabled={pending} onClick={() => start(async () => { await deleteConcert(id); router.refresh(); })}>×</button>;
}
