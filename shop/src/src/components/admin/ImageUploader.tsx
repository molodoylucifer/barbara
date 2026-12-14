"use client";
import { useRef, useState } from "react";

export function ImageUploader({ images, onChange }: { images: string[]; onChange: (v: string[]) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true); setErr(null);
    let next = [...images];
    for (const file of Array.from(files)) {
      const fd = new FormData(); fd.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setErr(`${file.name}: ${data.error || "ошибка загрузки"}`); continue; }
      next = [...next, data.url]; onChange(next);
    }
    setBusy(false);
    if (input.current) input.current.value = "";
  }
  const move = (i: number, d: number) => {
    const n = [...images]; const j = i + d;
    if (j < 0 || j >= n.length) return;
    [n[i], n[j]] = [n[j], n[i]]; onChange(n);
  };

  return (
    <div className="space-y-2">
      <div className="label">Фото (первое — обложка)</div>
      <div className="grid grid-cols-3 md:grid-cols-5 gap-px bg-black border border-black">
        {images.map((src, i) => (
          <div key={src} className="bg-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt="" className="aspect-[3/4] w-full object-cover bg-grey" />
            <div className="flex text-micro font-bold border-t border-black">
              <button type="button" className="flex-1 h-8" onClick={() => move(i, -1)}>←</button>
              <button type="button" className="flex-1 h-8" onClick={() => onChange(images.filter((_, k) => k !== i))}>✕</button>
              <button type="button" className="flex-1 h-8" onClick={() => move(i, 1)}>→</button>
            </div>
          </div>
        ))}
      </div>
      <input ref={input} type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif" hidden
        onChange={(e) => onFiles(e.target.files)} />
      <button type="button" className="btn-outline" disabled={busy} onClick={() => input.current?.click()}>
        {busy ? "Загрузка…" : "Загрузить фото"}
      </button>
      {err && <p className="text-body border border-black p-2">{err}</p>}
    </div>
  );
}
