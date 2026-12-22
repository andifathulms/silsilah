"use client";

import { createContext, useContext, useEffect, useId, useState } from "react";
import { ArrowLeft, ArrowRight, CircleAlert, Minus, Search, TrendingDown, TrendingUp, type LucideIcon } from "lucide-react";
import { ApiError, type Kpi as KpiData } from "@/lib/api";
import { fieldErrors, humanizeError, type T } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";
import { n, trend } from "@/lib/staff-format";
import type { User } from "@/lib/types";
import Button from "@/components/ui/Button";
import { ChipGroup } from "@/components/ui/Chip";
import Dialog from "@/components/ui/Dialog";
import Field, { Input } from "@/components/ui/Field";
import PageHeader from "@/components/ui/PageHeader";
import SegmentedControl from "@/components/ui/SegmentedControl";
import StatusPillBase from "@/components/ui/StatusPill";
import Tag from "@/components/ui/Tag";
import ErrorState from "@/components/ui/states/ErrorState";

/** The signed-in staff member, provided by components/staff/StaffShell.tsx. */
export const StaffContext = createContext<User | null>(null);
export const useStaffUser = () => useContext(StaffContext);

/** The page's title row: PageHeader (h1, subtitle, actions on the right from 760). */
export function Head({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: React.ReactNode }) {
  return <PageHeader title={title} subtitle={subtitle} actions={actions} />;
}

/** One choice out of a few, counts in the chips. Choosing the current chip again changes nothing. */
export function Filters<K extends string>({
  value, onChange, items, label,
}: { value: K; onChange: (k: K) => void; items: [K, string, number | undefined][]; label: string }) {
  return (
    <ChipGroup<K>
      label={label}
      options={items.map(([k, text, count]) => ({ value: k, label: text, count }))}
      value={[value]}
      onChange={(v) => {
        const next = v[0];
        if (next !== undefined && next !== value) onChange(next);
      }}
    />
  );
}

const RANGES = [7, 30, 90] as const;
export type RangeDays = (typeof RANGES)[number];
/** "7 hari · 30 hari · 90 hari". */
export function Range({ value, onChange }: { value: RangeDays; onChange: (d: RangeDays) => void }) {
  return (
    <SegmentedControl
      label="Rentang waktu"
      options={RANGES.map((d) => ({ value: String(d), label: `${d} hari` }))}
      value={String(value)}
      onChange={(v) => onChange(Number(v) as RangeDays)}
    />
  );
}

/** A search field with its icon inside; the label is for screen readers, the placeholder says what to type. */
export function SearchBox({
  value, onChange, placeholder, label,
}: { value: string; onChange: (v: string) => void; placeholder: string; label: string }) {
  return (
    <label className="bo-search">
      <Search size={20} aria-hidden />
      <span className="sr-only">{label}</span>
      <Input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
    </label>
  );
}

/** A number with its label and a note under it. `alert` says "Perlu dicek" in words before the note. */
export function KpiTile({ label, value, note, alert }: { label: string; value: React.ReactNode; note: React.ReactNode; alert?: boolean }) {
  return (
    <div className="bo-kpi">
      <dt>{label}</dt>
      <dd>{value}</dd>
      <dd className="bo-note">
        {alert && (
          <span className="bo-alert"><CircleAlert size={16} aria-hidden />Perlu dicek</span>
        )}
        {note}
      </dd>
    </div>
  );
}

const TREND_ICON = { up: TrendingUp, down: TrendingDown, flat: Minus } as const;
/** A KPI of the overview: "sebelumnya {before} · naik 12%". */
export function Kpi({ label, kpi, format = n }: { label: string; kpi: KpiData; format?: (v: number) => string }) {
  const tr = trend(kpi);
  const Icon = tr.dir === "none" ? null : TREND_ICON[tr.dir];
  return (
    <KpiTile
      label={label}
      value={format(kpi.value)}
      note={
        <>
          <span>sebelumnya {format(kpi.before)}</span>
          {Icon && (
            <span>· <Icon size={16} aria-hidden /> {tr.text}</span>
          )}
        </>
      }
    />
  );
}

export function Pager({ page, pages, onPage }: { page: number; pages: number; onPage: (p: number) => void }) {
  if (pages <= 1) return null;
  return (
    <nav className="bo-pager" aria-label="Halaman">
      <Button size={40} icon={ArrowLeft} disabled={page <= 1} onClick={() => onPage(page - 1)}>Sebelumnya</Button>
      <span className="bo-small">Halaman {n(page)} dari {n(pages)}</span>
      <Button size={40} iconEnd={ArrowRight} disabled={page >= pages} onClick={() => onPage(page + 1)}>Berikutnya</Button>
    </nav>
  );
}

/** Every plan looks the same: a neutral tag (DECISIONS §11.20). */
export function PlanPill({ name }: { code?: string; name: string }) {
  return <Tag>{name}</Tag>;
}

type Status = "danger" | "pending" | "success" | "info" | "neutral";
export const PAY_STATUS: Record<string, [string, Status]> = {
  pending: ["Menunggu", "pending"], paid: ["Lunas", "success"], failed: ["Gagal", "danger"], expired: ["Kedaluwarsa", "neutral"],
};
export const PRINT_STATUS: Record<string, [string, Status]> = {
  awaiting_payment: ["Menunggu bayar", "neutral"], paid: ["Siap produksi", "pending"], in_production: ["Produksi", "info"],
  shipped: ["Terkirim", "success"], cancelled: ["Batal", "neutral"],
};
export const ARTICLE_STATUS: Record<string, [string, Status]> = {
  draft: ["Draf", "neutral"], scheduled: ["Terjadwal", "pending"], live: ["Terbit", "success"],
};
/** The word with its icon and tint; "neutral" is a plain tag. */
export function StatusPill({ map, status }: { map: Record<string, [string, Status]>; status: string }) {
  const [word, tone] = map[status] ?? [status, "neutral"];
  return tone === "neutral" ? <Tag>{word}</Tag> : <StatusPillBase status={tone}>{word}</StatusPillBase>;
}

/** Something did not load: the section says so and offers to try again. */
export function ErrorNote({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  if (!error) return null;
  return <ErrorState level="section" error={error} onRetry={onRetry} />;
}

/** A table that turns each row into a card under 760 (staff.css); the explicit roles keep its meaning there. */
export function Table({ columns, children }: { columns: { label: string; align?: "right"; hidden?: boolean }[]; children: React.ReactNode }) {
  return (
    <div className="bo-table">
      <table role="table">
        <thead role="rowgroup">
          <tr role="row">
            {columns.map((c) => (
              <th key={c.label} role="columnheader" scope="col" className={c.align === "right" ? "is-right" : undefined}>
                {c.hidden ? <span className="sr-only">{c.label}</span> : c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup">{children}</tbody>
      </table>
    </div>
  );
}

export function Row({ children }: { children: React.ReactNode }) {
  return <tr role="row">{children}</tr>;
}

/** `label` is the column's name, shown before the value when the row is a card. */
export function Cell({ label, align, children }: { label?: string; align?: "right"; children: React.ReactNode }) {
  return (
    <td role="cell" data-label={label} className={align === "right" ? "is-right" : undefined}>
      <div>{children}</div>
    </td>
  );
}

/** One sentence when a list has nothing: no icon, no button. */
export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="card">{children}</p>;
}

/** A card with its own h2 (20/26), an icon before the words where the page needs one. */
export function Panel({ title, icon: Icon, children }: { title: string; icon?: LucideIcon; children: React.ReactNode }) {
  const id = useId();
  return (
    <section className="card bo-panel" aria-labelledby={id}>
      <h2 id={id}>{Icon && <Icon size={20} aria-hidden />}{title}</h2>
      {children}
    </section>
  );
}

/** A refused staff action in words: a known field error, else the body's own sentences (staff endpoints answer in
 *  Indonesian), else the general sentence. */
export function staffError(e: unknown, t: T): string {
  const generic = t("error.field.invalid");
  const known = Object.values(fieldErrors(e, t)).filter((s) => s && s !== generic);
  if (known.length) return known.join(" ");
  if (e instanceof ApiError && e.data && typeof e.data === "object" && !Array.isArray(e.data)) {
    const words = Object.entries(e.data as Record<string, unknown>)
      .filter(([k, v]) => k !== "code" && typeof v === "string")
      .map(([, v]) => v as string);
    if (words.length) return words.join(" ");
  }
  return humanizeError(e, t);
}

/** A staff action that needs a few words first (a reason, a transfer reference, a tracking number): one field, "Batal"
 *  and the action, which stays disabled until the text is long enough and says why. Refusals show under the field. */
export function ActionDialog({
  open, onClose, title, note, label, placeholder, min, why, action, danger, onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  note?: string;
  label: string;
  placeholder?: string;
  min: number;
  why: string;
  action: string;
  danger?: boolean;
  onSubmit: (text: string) => Promise<void>;
}) {
  const { t } = useI18n();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (open) {
      setText("");
      setError("");
      setBusy(false);
    }
  }, [open]);
  const short = text.trim().length < min;

  async function submit() {
    if (short) return;
    setBusy(true);
    setError("");
    try {
      await onSubmit(text.trim());
    } catch (e) {
      setError(staffError(e, t));
      setBusy(false);
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      width={440}
      footer={
        <>
          <Button onClick={onClose}>Batal</Button>
          <Button variant={danger ? "danger" : "filled"} loading={busy} disabled={short} reason={short ? why : undefined} onClick={submit}>
            {action}
          </Button>
        </>
      }
    >
      <div className="bo-form">
        {note && <p>{note}</p>}
        <Field label={label} error={error || undefined}>
          <Input value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} maxLength={300}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); submit(); } }} />
        </Field>
      </div>
    </Dialog>
  );
}
