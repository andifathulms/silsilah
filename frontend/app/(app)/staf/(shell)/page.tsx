"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { staff, type StaffOverview } from "@/lib/api";
import { ErrorNote, Filters, Head, Kpi } from "@/components/staff/ui";
import { ago, n, rupiahShort } from "@/lib/staff-format";

const WHEN = new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", weekday: "long", day: "numeric", month: "long", year: "numeric" });
const SHORT = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: "UTC" });

/** /staf: how the site is doing and what is waiting for you. */
export default function OverviewPage() {
  const [days, setDays] = useState<"7" | "30" | "90">("30");
  const [data, setData] = useState<StaffOverview | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    staff.overview(Number(days)).then(setData).catch((e) => setError(e.message));
  }, [days]);

  return (
    <div className="st-page">
      <Head title="Ringkasan" subtitle={WHEN.format(new Date())} actions={
        <Filters label="Rentang" value={days} onChange={setDays} items={[["7", "7 hari", undefined], ["30", "30 hari", undefined], ["90", "90 hari", undefined]]} />
      } />
      <ErrorNote error={error} />
      {!data ? (
        <p className="muted">Memuat…</p>
      ) : (
        <>
          <dl className="bo-kpis">
            <Kpi label="Pengguna baru" kpi={data.kpis.new_users} />
            <Kpi label="Pohon aktif" kpi={data.kpis.active_trees} />
            <Kpi label="Orang ditambahkan" kpi={data.kpis.people_added} />
            <Kpi label="Pendapatan" kpi={data.kpis.revenue} format={rupiahShort} />
          </dl>

          <div className="bo-grid2">
            <section className="bo-panel">
              <h2>Pendaftaran per hari</h2>
              <SignupChart rows={data.daily_signups} />
              <p className="muted text-xs">
                Total: {n(data.totals.users)} pengguna · {n(data.totals.trees)} pohon · {n(data.totals.people)} orang
              </p>
            </section>
            <section className="bo-panel">
              <h2>Perlu Anda</h2>
              <ul className="bo-todo">
                <Todo tone={data.needs.payments_pending ? "bad" : "ok"} href="/staf/pembayaran"
                  text={data.needs.payments_pending ? `${data.needs.payments_pending} transfer menunggu konfirmasi` : "Tidak ada transfer menunggu"}
                  sub={data.needs.payments_oldest ? `tertua ${ago(data.needs.payments_oldest)}` : undefined} />
                <Todo tone={data.needs.prints_to_produce ? "warn" : "ok"} href="/staf/cetak"
                  text={data.needs.prints_to_produce ? `${data.needs.prints_to_produce} pesanan cetak siap diproduksi` : "Tidak ada pesanan cetak baru"}
                  sub={data.needs.prints_in_production ? `${data.needs.prints_in_production} sedang diproduksi` : undefined} />
                <Todo tone={data.needs.plans_expiring ? "warn" : "ok"} href="/staf/paket"
                  text={data.needs.plans_expiring ? `${data.needs.plans_expiring} paket berakhir dalam 7 hari` : "Tidak ada paket yang segera berakhir"} />
                <Todo tone={data.needs.owners_away ? "warn" : "ok"} href="/staf/pohon?filter=away"
                  text={data.needs.owners_away ? `${data.needs.owners_away} pohon pemiliknya tidak aktif 60+ hari` : "Semua pemilik pohon aktif"} />
                <Todo tone={data.health.ok ? "ok" : "bad"} href="/staf/sistem"
                  text={data.health.ok ? "Server sehat" : "Server perlu dicek"}
                  sub={data.health.server ? `RAM bebas ${n(data.health.server.mem_available_mb)} MB · beban ${data.health.server.load[0]} · cadangan ${data.health.backup_at ? ago(data.health.backup_at) : "belum tercatat"}` : undefined} />
              </ul>
            </section>
          </div>

          <div className="bo-grid2">
            <section className="bo-panel">
              <h2>Corong pendaftar {days} hari terakhir</h2>
              <ol className="bo-funnel">
                {data.funnel.map((s) => (
                  <li key={s.key}>
                    <span>{s.label}</span>
                    <span className="num">{n(s.count)} <small className="muted">{s.key === "signed_up" ? "" : `${s.pct}%`}</small></span>
                    <i style={{ width: `${Math.max(s.pct, s.count ? 2 : 0)}%` }} />
                  </li>
                ))}
              </ol>
            </section>
            <section className="bo-panel">
              <h2>Paket aktif</h2>
              <dl className="bo-facts">
                {data.plans.filter((p) => p.trees || p.code === "gratis").map((p) => (
                  <div key={p.code}><dt>{p.name}</dt><dd className="num">{n(p.trees)} pohon</dd></div>
                ))}
                <div><dt>Kuota Warisan</dt><dd className="num">{n(data.warisan.sold)} / {n(data.warisan.cap)}</dd></div>
              </dl>
              <Link href="/staf/paket" className="text-sm">Kelola paket →</Link>
            </section>
          </div>
        </>
      )}
    </div>
  );
}

function Todo({ tone, text, sub, href }: { tone: "ok" | "warn" | "bad"; text: string; sub?: string; href: string }) {
  return (
    <li>
      <span className={`bo-sev ${tone}`} aria-hidden="true" />
      <span>{text}{sub && <small>{sub}</small>}</span>
      <Link href={href} className="btn sm">Buka</Link>
    </li>
  );
}

/** Daily signups as an area line, one y-scale with labelled gridlines. */
function SignupChart({ rows }: { rows: { day: string; count: number }[] }) {
  const W = 560;
  const H = 180;
  const L = 30;
  const R = 10;
  const T = 12;
  const B = 24;
  const max = Math.max(4, ...rows.map((r) => r.count));
  const step = Math.max(1, Math.ceil(max / 4));
  const top = step * 4;
  const x = (i: number) => L + (i * (W - L - R)) / Math.max(1, rows.length - 1);
  const y = (v: number) => T + (H - T - B) * (1 - v / top);
  const line = rows.map((r, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(r.count).toFixed(1)}`).join(" ");
  const last = rows[rows.length - 1];
  return (
    <svg className="bo-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Pendaftaran per hari, ${rows.length} hari`}>
      {[0, 1, 2, 3, 4].map((k) => (
        <g key={k}>
          <line className="grid" x1={L} x2={W - R} y1={y(k * step)} y2={y(k * step)} />
          <text className="lbl" x={L - 6} y={y(k * step) + 3} textAnchor="end">{k * step}</text>
        </g>
      ))}
      <path className="area" d={`${line} L${x(rows.length - 1)},${y(0)} L${x(0)},${y(0)} Z`} />
      <path className="line" d={line} />
      {last && <circle className="dot" cx={x(rows.length - 1)} cy={y(last.count)} r={4} />}
      {rows.length > 0 && (
        <>
          <text className="lbl" x={L} y={H - 6}>{SHORT.format(new Date(rows[0].day))}</text>
          <text className="lbl" x={W - R} y={H - 6} textAnchor="end">{SHORT.format(new Date(last.day))}</text>
        </>
      )}
    </svg>
  );
}
