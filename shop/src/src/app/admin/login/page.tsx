"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AdminLogin() {
  const router = useRouter();
  const [pw, setPw] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr(null);
    const res = await fetch("/api/admin/login", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: pw }),
    });
    if (!res.ok) { setBusy(false); return setErr("Неверный пароль"); }
    router.replace("/admin/products"); router.refresh();
  }
  return (
    <form onSubmit={submit} className="max-w-xs p-4 space-y-3">
      <h1 className="text-title uppercase font-bold">Admin</h1>
      <input className="field" type="password" placeholder="Пароль" autoFocus value={pw} onChange={(e) => setPw(e.target.value)} />
      {err && <p className="text-body border border-black p-2">{err}</p>}
      <button className="btn" disabled={busy || !pw}>Войти</button>
    </form>
  );
}
