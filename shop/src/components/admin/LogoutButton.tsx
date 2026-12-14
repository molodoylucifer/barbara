"use client";
import { useRouter } from "next/navigation";

export function LogoutButton() {
  const router = useRouter();
  return (
    <button className="label underline" onClick={async () => {
      await fetch("/api/admin/logout", { method: "POST" });
      router.replace("/admin/login"); router.refresh();
    }}>Выйти</button>
  );
}
