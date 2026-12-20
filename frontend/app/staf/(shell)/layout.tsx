"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeft, BookOpen, CreditCard, Gauge, Network, Package, ScrollText, Sparkles, Users,
} from "lucide-react";
import Logo from "@/components/Logo";
import ThemeToggle from "@/components/ThemeToggle";
import { staff, type Needs } from "@/lib/api";
import { useStaff } from "@/components/staff/useStaff";
import { StaffContext } from "@/components/staff/ui";
import "@/components/staff/staff.css";

const NAV: { href: string; label: string; icon: React.ReactNode; badge?: (n: Needs) => number; group?: string }[] = [
  { href: "/staf", label: "Ringkasan", icon: <Gauge size={16} /> },
  { href: "/staf/pengguna", label: "Pengguna", icon: <Users size={16} /> },
  { href: "/staf/pohon", label: "Pohon", icon: <Network size={16} /> },
  { href: "/staf/pembayaran", label: "Pembayaran", icon: <CreditCard size={16} />, badge: (n) => n.payments_pending, group: "Uang" },
  { href: "/staf/cetak", label: "Pesanan cetak", icon: <Package size={16} />, badge: (n) => n.prints_to_produce },
  { href: "/staf/paket", label: "Paket & langganan", icon: <Sparkles size={16} />, badge: (n) => n.plans_expiring },
  { href: "/staf/blog", label: "Blog", icon: <BookOpen size={16} />, group: "Konten" },
  { href: "/staf/sistem", label: "Sistem & log", icon: <ScrollText size={16} />, group: "Sistem" },
];

/** The backoffice shell: staff only, a sidebar with what's waiting, and the
 * section on the right. Search engines are kept out (next.config.js). */
export default function StaffLayout({ children }: { children: React.ReactNode }) {
  const user = useStaff();
  const path = usePathname();
  const [needs, setNeeds] = useState<Needs | null>(null);

  useEffect(() => {
    if (user) staff.badges().then(setNeeds).catch(() => {});
  }, [user, path]);

  if (!user) return <div className="bo-loading muted">Memuat…</div>;
  const active = (href: string) => (href === "/staf" ? path === "/staf" : path.startsWith(href));

  return (
    <StaffContext.Provider value={user}>
      <div className="bo">
        <aside className="bo-side">
          <Link href="/staf" className="bo-brand">
            <Logo size={20} className="on-dark" /> Jejak Silsilah <small>Staf</small>
          </Link>
          <nav aria-label="Backoffice">
            {NAV.map((item) => {
              const count = needs && item.badge ? item.badge(needs) : 0;
              return (
                <div key={item.href}>
                  {item.group && <span className="bo-group">{item.group}</span>}
                  <Link href={item.href} className="bo-link" aria-current={active(item.href) ? "page" : undefined}>
                    {item.icon}
                    <span>{item.label}</span>
                    {count > 0 && <span className="bo-badge num">{count}</span>}
                  </Link>
                </div>
              );
            })}
          </nav>
          <div className="bo-me">
            <span className="truncate">{user.username}{user.is_superuser ? " · superadmin" : " · staf"}</span>
            <div className="bo-me-actions">
              <Link href="/trees" className="bo-back"><ArrowLeft size={14} /> Ke aplikasi</Link>
              <ThemeToggle />
            </div>
          </div>
        </aside>
        <main className="bo-main">{children}</main>
      </div>
    </StaffContext.Provider>
  );
}
