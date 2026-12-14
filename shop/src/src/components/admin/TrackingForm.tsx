"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export function TrackingForm({ orderId, initial }: { orderId: string; initial: string | null }) {
  const router = useRouter();
  const [track, setTrack] = useState(initial ?? "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function save() {
    setBusy(true); setErr(null);
    const res = await fetch(`/api/admin/orders/${orderId}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tracking_number: track }),
    });
    setBusy(false);
    if (!res.ok) return setErr((await res.json().catch(() => ({}))).error || "Ошибка");
    router.refresh();
  }
  return (
    <div className="space-y-1">
      <div className="flex gap-px bg-black border border-black">
        <input className="field border-0" placeholder="Трек-номер" value={track} onChange={(e) => setTrack(e.target.value)} />
        <button className="h-12 px-4 bg-black text-white font-bold uppercase text-body" disabled={busy} onClick={save}>OK</button>
      </div>
      <p className="text-micro text-black/60">Есть трек → «Отправлен». Пусто → снова «Новый».</p>
      {err && <p className="text-body border border-black p-1">{err}</p>}
    </div>
  );
}
