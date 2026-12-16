"use client";
import Link from "next/link";
import { useEffect, useState } from "react";

export function CookieBanner() {
  const [show, setShow] = useState(false);
  useEffect(() => { setShow(localStorage.getItem("cookie_ok") !== "1"); }, []);
  if (!show) return null;
  return (
    <div className="fixed bottom-0 inset-x-0 z-50 bg-white border-t border-black p-3 flex flex-wrap items-center gap-3 text-micro">
      <p className="flex-1 min-w-[220px]">
        Мы используем cookie и локальное хранилище браузера (корзина, работа сайта). Продолжая, вы соглашаетесь с{" "}
        <Link href="/privacy" className="underline">политикой конфиденциальности</Link>.
      </p>
      <button className="border border-black bg-black text-white h-9 px-5 uppercase"
        onClick={() => { localStorage.setItem("cookie_ok", "1"); setShow(false); }}>Ок</button>
    </div>
  );
}
