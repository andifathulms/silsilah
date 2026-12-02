"use client";

import { createContext, useContext } from "react";
import type { Kpi } from "@/lib/api";
import type { User } from "@/lib/types";

/** The signed-in staff member, provided by app/staf/(shell)/layout.tsx. */
export const StaffContext = createContext<User | null>(null);
export const useStaffUser = () => useContext(StaffContext);

const NUM = new Intl.NumberFormat("id-ID");
export const n = (v: number | null | undefined) => (v == null ? "–" : NUM.format(v));
export const rupiah = (v: number) => `Rp ${NUM.format(v)}`;
export const rupiahShort = (v: number) =>
  v >= 1_000_000 ? `Rp ${(v / 1_000_000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} jt` : rupiah(v);

export function bytes(v: number | null | undefined): string {
  if (v == null) return "–";
  const units = ["B", "KB", "MB", "GB", "TB"];
  let i = 0;
  let x = v;
  while (x >= 1024 && i < units.length - 1) {
    x /= 1024;
    i++;
  }
  return `${x.toLocaleString("id-ID", { maximumFractionDigits: i ? 1 : 0 })} ${units[i]}`;
}

const DAY = new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "short", year: "numeric" });
const DAYTIME = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
});
export const date = (iso: string | null | undefined) => (iso ? DAY.format(new Date(iso)) : "–");
export const dateTime = (iso: string | null | undefined) => (iso ? `${DAYTIME.format(new Date(iso))}` : "–");

const REL = new Intl.RelativeTimeFormat("id-ID", { numeric: "auto" });
/** "hari ini", "3 hari lalu", "dalam 5 hari". */
export function ago(iso: string | null | undefined): string {
  if (!iso) return "belum pernah";
  const diff = (new Date(iso).getTime() - Date.now()) / 1000;
  const abs = Math.abs(diff);
  if (abs < 3600) return REL.format(Math.round(diff / 60), "minute");
  if (abs < 86400) return REL.format(Math.round(diff / 3600), "hour");
  if (abs < 86400 * 45) return REL.format(Math.round(diff / 86400), "day");
  if (abs < 86400 * 365) return REL.format(Math.round(diff / (86400 * 30)), "month");
  return REL.format(Math.round(diff / (86400 * 365)), "year");
}

export function KpiTile({ label, kpi, format = n, note }: { label: string; kpi: Kpi; format?: (v: number) => string; note?: string }) {
  const c = kpi.change_pct;
  return (
    <div className="bo-kpi">
      <dt>{label}</dt>
      <dd className="num">{format(kpi.value)}</dd>
      <span className={`bo-delta${c != null && c < 0 ? " down" : ""}`}>
        {note ?? (c == null ? `sebelumnya ${format(kpi.before)}` : `${c > 0 ? "+" : ""}${c}% vs periode lalu`)}
      </span>
    </div>
  );
}

export function Filters<K extends string>({
  value, onChange, items, label,
}: { value: K; onChange: (k: K) => void; items: [K, string, number | undefined][]; label: string }) {
  return (
    <div className="st-tabs" role="tablist" aria-label={label}>
      {items.map(([k, text, count]) => (
        <button key={k || "all"} role="tab" aria-selected={value === k} className="st-tab" onClick={() => onChange(k)}>
          {text} {count != null && <span className="num">{n(count)}</span>}
        </button>
      ))}
    </div>
  );
}

export function Pager({ page, pages, onPage }: { page: number; pages: number; onPage: (p: number) => void }) {
  if (pages <= 1) return null;
  return (
    <nav className="bo-pager" aria-label="Halaman">
      <button className="sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>← Sebelumnya</button>
      <span className="muted text-sm num">Halaman {page} dari {pages}</span>
      <button className="sm" disabled={page >= pages} onClick={() => onPage(page + 1)}>Berikutnya →</button>
    </nav>
  );
}

const PLAN_TONE: Record<string, string> = { gratis: "grey", keluarga: "", warisan: "gold" };
export function PlanPill({ code, name }: { code: string; name: string }) {
  const tone = code.startsWith("paguyuban") ? "gold" : PLAN_TONE[code] ?? "";
  return <span className={`bo-pill ${tone}`}>{name}</span>;
}

export function Head({ title, sub, children }: { title: string; sub?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <header className="bo-head">
      <div>
        <h1 className="st-title">{title}</h1>
        {sub && <p className="muted text-sm">{sub}</p>}
      </div>
      {children && <div className="bo-head-side">{children}</div>}
    </header>
  );
}

export function ErrorNote({ error }: { error: string }) {
  return error ? <div className="error">{error}</div> : null;
}

export const PAY_STATUS: Record<string, [string, string]> = {
  pending: ["Menunggu", "gold"], paid: ["Lunas", ""], failed: ["Gagal", "bad"], expired: ["Kedaluwarsa", "bad"],
};
export const PRINT_STATUS: Record<string, [string, string]> = {
  awaiting_payment: ["Menunggu bayar", "grey"], paid: ["Siap produksi", "gold"], in_production: ["Produksi", "grey"],
  shipped: ["Terkirim", ""], cancelled: ["Batal", "bad"],
};
export function StatusPill({ map, status }: { map: Record<string, [string, string]>; status: string }) {
  const [label, tone] = map[status] ?? [status, "grey"];
  return <span className={`bo-pill ${tone}`}>{label}</span>;
}
