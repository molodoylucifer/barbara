import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { guard } from "@/lib/admin-auth";
import { BUCKET, supabaseAdmin } from "@/lib/supabase/server";

const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif" };
const MAX = 5 * 1024 * 1024;

// Один файл за запрос (чтобы не упираться в лимит тела на хостинге).
export async function POST(req: Request) {
  const denied = await guard(); if (denied) return denied;
  const file = (await req.formData().catch(() => null))?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Нет файла" }, { status: 400 });
  const ext = EXT[file.type];
  if (!ext) return NextResponse.json({ error: "Только JPG, PNG, WebP, AVIF" }, { status: 400 });
  if (file.size > MAX) return NextResponse.json({ error: "Файл больше 5 МБ" }, { status: 400 });

  const path = `${new Date().getFullYear()}/${randomUUID()}.${ext}`;
  const { error } = await supabaseAdmin.storage.from(BUCKET).upload(path, file, {
    contentType: file.type, cacheControl: "31536000",
  });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const { data } = supabaseAdmin.storage.from(BUCKET).getPublicUrl(path);
  return NextResponse.json({ url: data.publicUrl });
}
