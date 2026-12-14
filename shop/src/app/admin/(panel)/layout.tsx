import Link from "next/link";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/admin-auth";
import { LogoutButton } from "@/components/admin/LogoutButton";

export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  if (!(await isAdmin())) redirect("/admin/login");
  return (
    <div>
      <nav className="flex items-center gap-4 h-12 px-3 md:px-4 border-b border-black label">
        <Link href="/admin/products">Товары</Link>
        <Link href="/admin/orders">Заказы</Link>
        <span className="ml-auto"><LogoutButton /></span>
      </nav>
      {children}
    </div>
  );
}
