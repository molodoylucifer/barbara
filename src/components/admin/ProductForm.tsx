"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { SIZES, type Product, type Size } from "@/types";
import { ImageUploader } from "./ImageUploader";

const RU: Record<string, string> = { а:"a",б:"b",в:"v",г:"g",д:"d",е:"e",ё:"e",ж:"zh",з:"z",и:"i",й:"y",к:"k",л:"l",м:"m",н:"n",о:"o",п:"p",р:"r",с:"s",т:"t",у:"u",ф:"f",х:"h",ц:"ts",ч:"ch",ш:"sh",щ:"sch",ъ:"",ы:"y",ь:"",э:"e",ю:"yu",я:"ya" };
const slugify = (s: string) =>
  s.toLowerCase().split("").map((c) => RU[c] ?? c).join("").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

export function ProductForm({ product }: { product?: Product }) {
  const router = useRouter();
  const [v, setV] = useState({
    name: product?.name ?? "", slug: product?.slug ?? "", price: String(product?.price ?? ""),
    description: product?.description ?? "", composition: product?.composition ?? "",
    sort_order: String(product?.sort_order ?? 0),
    is_active: product?.is_active ?? true, is_featured: product?.is_featured ?? false,
  });
  const [sizes, setSizes] = useState<Record<Size, string>>(
    Object.fromEntries(SIZES.map((s) => [s, String(product?.sizes?.[s] ?? 0)])) as Record<Size, string>);
  const [images, setImages] = useState<string[]>(product?.images ?? []);
  const [slugTouched, setSlugTouched] = useState(!!product);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError(null);
    const res = await fetch(product ? `/api/admin/products/${product.id}` : "/api/admin/products", {
      method: product ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...v, price: Number(v.price), sort_order: Number(v.sort_order), images,
        sizes: Object.fromEntries(SIZES.map((s) => [s, Number(sizes[s])])),
      }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(data.error || "Ошибка сохранения");
    router.push("/admin/products"); router.refresh();
  }

  async function del() {
    if (!product || !confirm("Удалить товар и его фото? Это нельзя отменить. Лучше просто скрыть.")) return;
    setBusy(true);
    const res = await fetch(`/api/admin/products/${product.id}`, { method: "DELETE" });
    if (!res.ok) { setBusy(false); return setError("Не удалось удалить"); }
    router.push("/admin/products"); router.refresh();
  }

  return (
    <form onSubmit={save} className="space-y-4 p-3 md:p-4 max-w-2xl">
      <input className="field" placeholder="Название" required value={v.name}
        onChange={(e) => setV({ ...v, name: e.target.value, slug: slugTouched ? v.slug : slugify(e.target.value) })} />
      <input className="field" placeholder="slug (латиницей)" required value={v.slug}
        onChange={(e) => { setSlugTouched(true); setV({ ...v, slug: e.target.value }); }} />
      <input className="field" type="number" min="0" step="1" placeholder="Цена, ₽" required value={v.price}
        onChange={(e) => setV({ ...v, price: e.target.value })} />
      <textarea className="field h-28 py-2" placeholder="Описание" value={v.description}
        onChange={(e) => setV({ ...v, description: e.target.value })} />
      <input className="field" placeholder="Состав" value={v.composition}
        onChange={(e) => setV({ ...v, composition: e.target.value })} />

      <div>
        <div className="label mb-1">Остатки по размерам (0 = нет в наличии)</div>
        <div className="grid grid-cols-4 gap-px bg-black border border-black">
          {SIZES.map((s) => (
            <label key={s} className="bg-white p-2 label">{s}
              <input className="field mt-1" type="number" min="0" step="1" value={sizes[s]}
                onChange={(e) => setSizes({ ...sizes, [s]: e.target.value })} />
            </label>
          ))}
        </div>
      </div>

      <ImageUploader images={images} onChange={setImages} />

      <label className="flex items-center gap-2 label"><input type="checkbox" checked={v.is_featured}
        onChange={(e) => setV({ ...v, is_featured: e.target.checked })} /> Топовая коллекция / наверх на главной</label>
      <label className="flex items-center gap-2 label"><input type="checkbox" checked={v.is_active}
        onChange={(e) => setV({ ...v, is_active: e.target.checked })} /> Показывать на сайте (снять = скрыть)</label>
      <label className="label block">Порядок (меньше = выше)
        <input className="field mt-1" type="number" step="1" value={v.sort_order}
          onChange={(e) => setV({ ...v, sort_order: e.target.value })} /></label>

      {error && <p className="label bg-black text-white p-2">{error}</p>}
      <button className="btn" disabled={busy}>{busy ? "Сохранение…" : "Сохранить"}</button>
      {product && <button type="button" className="btn-outline" disabled={busy} onClick={del}>Удалить товар</button>}
    </form>
  );
}
