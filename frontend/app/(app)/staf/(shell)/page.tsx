"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Calendar, Check, CircleAlert, CreditCard, Printer, User, type LucideIcon } from "lucide-react";
import Button from "@/components/ui/Button";
import Skeleton from "@/components/ui/states/Skeleton";
import SupportDialog from "@/components/staff/SupportDialog";
import {
  Cell, ErrorNote, Head, Kpi, Panel, PlanPill, Range, Row, Table, useStaffUser, type RangeDays,
} from "@/components/staff/ui";
import { staff, type StaffOverview, type StaffTreeRow } from "@/lib/api";
import { day, num } from "@/lib/format";
import { ago, n, rupiahShort } from "@/lib/staff-format";

/** /staf: how the site is doing and what is waiting for you (Staf frame 1). */
export default function OverviewPage() {
  const [days, setDays] = useState<RangeDays>(30);
  const [data, setData] = useState<StaffOverview | null>(null);
  const [error, setError] = useState<unknown>(null);

  const load = useCallback(() => {
    setError(null);
    staff.overview(days).then(setData).catch(setError);
  }, [days]);
  useEffect(load, [load]);

  return (
    <>
      <Head title="Ringkasan" actions={<Range value={days} onChange={setDays} />} />
      {error ? (
        <ErrorNote error={error} onRetry={load} />
      ) : !data ? (
        <Loading />
      ) : (
        <>
          <dl className="bo-kpis">
            <Kpi label="Pengguna baru" kpi={data.kpis.new_users} />
            <Kpi label="Pohon aktif" kpi={data.kpis.active_trees} />
            <Kpi label="Orang ditambahkan" kpi={data.kpis.people_added} />
            <Kpi label="Pendapatan" kpi={data.kpis.revenue} format={rupiahShort} />
          </dl>
          <Todo data={data} />
          <NewestTrees />
          <div className="bo-grid2">
            <Panel title="Pendaftaran per hari">
              <SignupChart rows={data.daily_signups} />
              <p className="bo-small">
                Total: {n(data.totals.users)} pengguna · {n(data.totals.trees)} pohon · {n(data.totals.people)} orang
              </p>
            </Panel>
            <Panel title={`Corong pendaftar ${days} hari terakhir`}>
              <ol className="bo-meter">
                {data.funnel.map((s) => (
                  <li key={s.key}>
                    <span>{s.label}</span>
                    <span>{n(s.count)}{s.key === "signed_up" ? "" : ` · ${num(s.pct)}%`}</span>
                    <span className="track" aria-hidden><i style={{ width: `${Math.max(s.pct, s.count ? 2 : 0)}%` }} /></span>
                  </li>
                ))}
              </ol>
            </Panel>
          </div>
          <Panel title="Paket aktif">
            <dl className="bo-facts">
              {data.plans.filter((p) => p.trees || p.code === "gratis").map((p) => (
                <div key={p.code}><dt>{p.name}</dt><dd>{n(p.trees)} pohon</dd></div>
              ))}
              <div><dt>Kuota Warisan</dt><dd>{n(data.warisan.sold)} / {n(data.warisan.cap)}</dd></div>
            </dl>
            <Link href="/staf/paket" className="bo-a">Kelola paket <ArrowRight size={20} aria-hidden /></Link>
          </Panel>
        </>
      )}
    </>
  );
}

function Loading() {
  return (
    <>
      <div className="bo-kpis">
        {[0, 1, 2, 3].map((i) => <Skeleton key={i} height={128} radius="md" />)}
      </div>
      <Skeleton height={200} radius="md" />
      <Skeleton height={280} radius="md" />
    </>
  );
}

type TodoRow = { icon: LucideIcon; text: string; small?: string; href?: string; bad?: boolean };

/** "Perlu Anda": a row with work has its icon and "Buka"; a row without has a check and no button. */
function Todo({ data }: { data: StaffOverview }) {
  const { needs, health } = data;
  const server = health.server;
  const serverSmall = server
    ? `RAM bebas ${n(server.mem_available_mb)} MB · beban ${num(server.load[0], "id", 2)} · cadangan ${ago(health.backup_at)}`
    : undefined;
  const rows: TodoRow[] = [
    needs.payments_pending
      ? { icon: CreditCard, text: `Transfer menunggu konfirmasi · ${n(needs.payments_pending)}`,
          small: needs.payments_oldest ? `tertua ${ago(needs.payments_oldest)}` : undefined, href: "/staf/pembayaran" }
      : { icon: Check, text: "Tidak ada transfer menunggu" },
    needs.prints_to_produce
      ? { icon: Printer, text: `Pesanan cetak untuk diproduksi · ${n(needs.prints_to_produce)}`,
          small: needs.prints_in_production ? `${n(needs.prints_in_production)} sedang diproduksi` : undefined, href: "/staf/cetak" }
      : { icon: Check, text: "Tidak ada pesanan cetak baru" },
    needs.plans_expiring
      ? { icon: Calendar, text: `Paket berakhir dalam 7 hari · ${n(needs.plans_expiring)}`, href: "/staf/paket" }
      : { icon: Check, text: "Tidak ada paket yang segera berakhir" },
    needs.owners_away
      ? { icon: User, text: `Pemilik tidak aktif 60 hari · ${n(needs.owners_away)}`, href: "/staf/pohon?filter=away" }
      : { icon: Check, text: "Semua pemilik pohon aktif" },
    health.ok
      ? { icon: Check, text: "Server sehat", small: serverSmall }
      : { icon: CircleAlert, text: "Server perlu dicek", small: serverSmall, href: "/staf/sistem", bad: true },
  ];
  return (
    <Panel title="Perlu Anda">
      <ul className="bo-todo">
        {rows.map((r) => (
          <li key={r.text}>
            <r.icon size={20} aria-hidden className={r.bad ? "is-bad" : r.href ? undefined : "is-done"} />
            <div>
              <p>{r.text}</p>
              {r.small && <p className="bo-small">{r.small}</p>}
            </div>
            {r.href && <Button size={40} href={r.href}>Buka</Button>}
          </li>
        ))}
      </ul>
    </Panel>
  );
}

/** "Pohon terbaru": the five newest trees, counts only; opening one takes a reason. */
function NewestTrees() {
  const me = useStaffUser();
  const [rows, setRows] = useState<StaffTreeRow[] | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [open, setOpen] = useState<{ id: number; name: string } | null>(null);

  const load = useCallback(() => {
    setError(null);
    staff.trees({ sort: "new" }).then((d) => setRows(d.results.slice(0, 5))).catch(setError);
  }, []);
  useEffect(load, [load]);

  return (
    <section className="bo-section" aria-labelledby="bo-newest">
      <h2 id="bo-newest">Pohon terbaru</h2>
      {error ? (
        <ErrorNote error={error} onRetry={load} />
      ) : !rows ? (
        <Skeleton height={200} radius="md" />
      ) : (
        <Table
          columns={[
            { label: "Pohon" }, { label: "Pemilik" }, { label: "Orang", align: "right" }, { label: "Paket" },
            { label: "Diubah" }, { label: "Tindakan", hidden: true },
          ]}
        >
          {rows.map((t) => (
            <Row key={t.id}>
              <Cell><Link href={`/staf/pohon/${t.id}`} className="bo-a is-strong">{t.name}</Link></Cell>
              <Cell label="Pemilik">{t.owner.name || t.owner.username}</Cell>
              <Cell label="Orang" align="right">{n(t.people)}</Cell>
              <Cell label="Paket"><PlanPill name={t.plan_name} /></Cell>
              <Cell label="Diubah">{ago(t.last_changed)}</Cell>
              <Cell>
                <div className="bo-row">
                  <Button size={40} onClick={() => setOpen({ id: t.id, name: t.name })}>Buka untuk bantuan</Button>
                  {me?.is_superuser && <Link href={`/staf/bantuan/${t.id}`} className="bo-a">Lihat pohon</Link>}
                </div>
              </Cell>
            </Row>
          ))}
        </Table>
      )}
      {open && <SupportDialog tree={open} open onClose={() => setOpen(null)} />}
    </section>
  );
}

/** Daily signups: the words are HTML beside the SVG, so they stay 14 px at every width. */
function SignupChart({ rows }: { rows: { day: string; count: number }[] }) {
  const W = 560;
  const H = 160;
  const max = Math.max(4, ...rows.map((r) => r.count));
  const top = Math.max(1, Math.ceil(max / 4)) * 4;
  const x = (i: number) => (i * W) / Math.max(1, rows.length - 1);
  const y = (v: number) => H * (1 - v / top);
  const line = rows.map((r, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(r.count).toFixed(1)}`).join(" ");
  const peak = Math.max(0, ...rows.map((r) => r.count));
  return (
    <figure className="bo-chart" role="img" aria-label={`Pendaftaran per hari, ${rows.length} hari, tertinggi ${peak}`}>
      <div className="y" aria-hidden>
        <span>{n(top)}</span>
        <span>{n(top / 2)}</span>
        <span>0</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden>
        {[0, 0.5, 1].map((k) => (
          <line key={k} className="grid" x1={0} x2={W} y1={y(top * k)} y2={y(top * k)} />
        ))}
        {rows.length > 0 && <path className="area" d={`${line} L${x(rows.length - 1)},${H} L0,${H} Z`} />}
        {rows.length > 0 && <path className="line" d={line} />}
      </svg>
      {rows.length > 0 && (
        <div className="x" aria-hidden>
          <span>{day(rows[0].day)}</span>
          <span>{day(rows[rows.length - 1].day)}</span>
        </div>
      )}
    </figure>
  );
}
