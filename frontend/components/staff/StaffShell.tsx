"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeft, BookOpen, Calendar, CreditCard, House, Menu as MenuIcon, Network, Printer, Settings, Users, type LucideIcon,
} from "lucide-react";
import Wordmark from "@/components/brand/Wordmark";
import Button from "@/components/ui/Button";
import CountBadge from "@/components/ui/CountBadge";
import Dialog from "@/components/ui/Dialog";
import Tag from "@/components/ui/Tag";
import Skeleton from "@/components/ui/states/Skeleton";
import { staff, type Needs } from "@/lib/api";
import type { User } from "@/lib/types";
import { StaffContext } from "./ui";
import { useStaff } from "./useStaff";

type Item = { href: string; label: string; icon: LucideIcon; count?: (n: Needs) => number; words?: string };
const GROUPS: { title?: string; items: Item[] }[] = [
  {
    items: [
      { href: "/staf", label: "Ringkasan", icon: House },
      { href: "/staf/pengguna", label: "Pengguna", icon: Users },
      { href: "/staf/pohon", label: "Pohon", icon: Network },
    ],
  },
  {
    title: "Uang",
    items: [
      { href: "/staf/pembayaran", label: "Pembayaran", icon: CreditCard, count: (n) => n.payments_pending, words: "transfer menunggu" },
      { href: "/staf/cetak", label: "Pesanan cetak", icon: Printer, count: (n) => n.prints_to_produce, words: "pesanan siap produksi" },
      { href: "/staf/paket", label: "Paket & langganan", icon: Calendar, count: (n) => n.plans_expiring, words: "paket segera berakhir" },
    ],
  },
  { title: "Konten", items: [{ href: "/staf/blog", label: "Blog", icon: BookOpen }] },
  { title: "Sistem", items: [{ href: "/staf/sistem", label: "Sistem & log", icon: Settings }] },
];

/** The item a path belongs to: a support session belongs to "Pohon". */
function isCurrent(href: string, path: string): boolean {
  if (href === "/staf") return path === "/staf";
  if (href === "/staf/pohon" && path.startsWith("/staf/bantuan")) return true;
  return path === href || path.startsWith(`${href}/`);
}

function Nav({ user, needs, path, onNavigate }: { user: User; needs: Needs | null; path: string; onNavigate?: () => void }) {
  return (
    <>
      <div className="bo-nav">
        {GROUPS.map((g, i) => (
          <div className="bo-nav-group" key={g.title ?? i}>
            {g.title && <p>{g.title}</p>}
            {g.items.map((it) => {
              const count = needs && it.count ? it.count(needs) : 0;
              return (
                <Link
                  key={it.href}
                  href={it.href}
                  className="bo-link"
                  aria-current={isCurrent(it.href, path) ? "page" : undefined}
                  onClick={onNavigate}
                >
                  <it.icon size={20} aria-hidden />
                  <span>{it.label}</span>
                  <CountBadge n={count} label={`${count} ${it.words ?? ""}`} />
                </Link>
              );
            })}
          </div>
        ))}
      </div>
      <div className="bo-foot">
        <p>{user.display_name || user.username} · {user.is_superuser ? "superadmin" : "staf"}</p>
        <Link href="/trees" className="bo-link" onClick={onNavigate}>
          <ArrowLeft size={20} aria-hidden />
          <span>Ke aplikasi</span>
        </Link>
      </div>
    </>
  );
}

function Brand() {
  return (
    <div className="bo-brand">
      <Wordmark href="/staf" />
      <Tag>Staf</Tag>
    </div>
  );
}

/** The backoffice frame (Staf frame 1): a light sidebar from 1024, a bar with "Menu" below it. Staff only; what is
 *  waiting is counted again on every route change. Search engines are kept out (next.config.js). */
export default function StaffShell({ children }: { children: React.ReactNode }) {
  const user = useStaff();
  const path = usePathname();
  const [needs, setNeeds] = useState<Needs | null>(null);
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    if (user) staff.badges().then(setNeeds).catch(() => {});
  }, [user, path]);

  if (!user)
    return (
      <div className="bo" aria-busy="true">
        <div className="bo-side">
          <Skeleton width={160} height={28} />
          <Skeleton height={240} radius="md" />
        </div>
        <div className="bo-bar">
          <Skeleton width={160} height={28} />
        </div>
        <div className="bo-main">
          <Skeleton width={240} height={38} />
          <Skeleton height={120} radius="md" />
          <Skeleton height={240} radius="md" />
        </div>
      </div>
    );

  const flush = path.startsWith("/staf/bantuan/");
  return (
    <StaffContext.Provider value={user}>
      <div className="bo">
        <nav className="bo-side" aria-label="Menu staf">
          <Brand />
          <Nav user={user} needs={needs} path={path} />
        </nav>
        <header className="bo-bar">
          <Wordmark href="/staf" />
          <Tag>Staf</Tag>
          <Button icon={MenuIcon} onClick={() => setMenu(true)}>Menu</Button>
        </header>
        <main className={`bo-main${flush ? " is-flush" : ""}`} id="main">
          {children}
        </main>
        <Dialog open={menu} onClose={() => setMenu(false)} title="Menu staf">
          <nav aria-label="Menu staf">
            <Nav user={user} needs={needs} path={path} onNavigate={() => setMenu(false)} />
          </nav>
        </Dialog>
      </div>
    </StaffContext.Provider>
  );
}
