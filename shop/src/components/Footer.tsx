import Link from "next/link";
import { seller, year } from "@/lib/seller";

export function Footer() {
  return (
    <footer className="mt-12 border-t border-black/10 px-4 py-6 text-micro space-y-3">
      <nav className="flex flex-wrap gap-x-4 gap-y-1 uppercase">
        <Link href="/offer">Оферта</Link>
        <Link href="/privacy">Конфиденциальность</Link>
        <Link href="/delivery-returns">Доставка и возврат</Link>
        <Link href="/contacts">Контакты и реквизиты</Link>
      </nav>
      <p className="text-black/60">{seller.name} · ИНН {seller.inn}</p>
      <p className="text-black/60">© {year} Все права защищены</p>
    </footer>
  );
}
