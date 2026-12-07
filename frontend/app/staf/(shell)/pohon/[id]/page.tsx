"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Eye, Lock } from "lucide-react";
import { ApiError, staff, type StaffTreeDetail } from "@/lib/api";
import { ErrorNote, Head, PlanPill, ago, bytes, date, dateTime, n, rupiah , PAY_STATUS, PRINT_STATUS, StatusPill } from "@/components/staff/ui";

const KINSHIP: Record<string, string> = { umum: "Umum", jawa: "Jawa", sunda: "Sunda", batak: "Batak", minang: "Minang", bugis: "Bugis" };

/** /staf/pohon/<id>: a tree's size, members, proposals and money. Seeing the
 * people inside takes "Buka untuk bantuan". */
export default function TreeDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number(use(params).id);
  const router = useRouter();
  const [t, setT] = useState<StaffTreeDetail | null>(null);
  const [error, setError] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    staff.tree(id).then(setT).catch((e) => setError(e.message));
  }, [id]);

  async function open() {
    setBusy(true);
    setError("");
    try {
      await staff.openSupport(id, reason);
      router.push(`/staf/bantuan/${id}`);
    } catch (e) {
      setError(e instanceof ApiError ? Object.values((e.data as Record<string, string>) ?? {}).join(" ") || e.message : "Gagal.");
      setBusy(false);
    }
  }

  if (!t) return <div className="st-page"><ErrorNote error={error} />{!error && <p className="muted">Memuat…</p>}</div>;
  const active = t.support.active_until && new Date(t.support.active_until).getTime() > Date.now();

  return (
    <div className="st-page">
      <Link href="/staf/pohon" className="st-crumb bo-crumb"><ArrowLeft size={14} /> Semua pohon</Link>
      <Head title={t.name} sub={<>milik <Link href={`/staf/pengguna/${t.owner.id}`}>{t.owner.name || t.owner.username}</Link> · dibuat {date(t.created_at)}</>}>
        <PlanPill code={t.plan} name={t.plan_name} />
      </Head>
      <ErrorNote error={error} />

      <dl className="bo-kpis">
        <div className="bo-kpi"><dt>Orang</dt><dd className="num">{n(t.people)}</dd><span className="bo-delta">{t.max_people ? `batas ${n(t.max_people)}` : "tanpa batas"}</span></div>
        <div className="bo-kpi"><dt>Generasi</dt><dd className="num">{n(t.generations)}</dd><span className="bo-delta">{n(t.relationships)} hubungan</span></div>
        <div className="bo-kpi"><dt>Anggota</dt><dd className="num">{n(t.members)}</dd><span className="bo-delta">{t.roles.editor} editor · {t.roles.viewer} viewer</span></div>
        <div className="bo-kpi"><dt>Penyimpanan</dt><dd className="num">{bytes(t.storage_bytes)}</dd><span className="bo-delta">foto, dokumen, rekaman</span></div>
      </dl>

      <div className="bo-grid2">
        <section className="bo-panel">
          <h2>Detail</h2>
          <dl className="bo-facts">
            <div><dt>Pemilik</dt><dd>{t.owner.name || t.owner.username} · {t.owner_email || "tanpa email"}</dd></div>
            <div><dt>Admin cadangan</dt><dd>{t.backup_owner ?? "belum ada"}</dd></div>
            <div><dt>Pemilik terakhir aktif</dt><dd>{ago(t.owner_last_seen_at)}</dd></div>
            <div><dt>Terakhir diubah</dt><dd>{ago(t.last_changed)}</dd></div>
            <div><dt>Persetujuan</dt><dd>{t.approval_mode === "contributors" ? "Usulan editor perlu disetujui" : "Editor langsung menulis"}</dd></div>
            <div><dt>Usulan</dt><dd className="num">{n(t.proposals.pending)} menunggu · {n(t.proposals.total)} total</dd></div>
            <div><dt>Undangan & tautan</dt><dd className="num">{n(t.invitations_open)} undangan aktif · {n(t.share_links)} tautan berbagi</dd></div>
            <div><dt>Istilah kerabat</dt><dd>{KINSHIP[t.kinship_style] ?? t.kinship_style}</dd></div>
            <div><dt>Paket</dt><dd>{t.plan_name}{t.plan_expires_at && `, berakhir ${date(t.plan_expires_at)}`}</dd></div>
            {!t.can_view_full && (
              <div><dt>Nama orang</dt><dd className="muted"><span className="bo-redact" aria-hidden="true" /> disembunyikan</dd></div>
            )}
          </dl>
        </section>

        {t.can_view_full ? (
          <section className="bo-panel bo-lock">
            <h2><Eye size={13} /> Pohon lengkap</h2>
            <p className="text-sm">
              Sebagai superadmin Anda bisa melihat seluruh pohon ini apa adanya, termasuk data orang yang masih hidup.
              Hanya bisa dilihat, dan tercatat di log.
            </p>
            <Link href={`/staf/bantuan/${id}`} className="btn primary"><Eye size={15} /> Lihat pohon lengkap</Link>
            {t.support.recent.length > 0 && (
              <div className="bo-log">
                {t.support.recent.map((s, i) => <span key={i}>{dateTime(s.at)} · {s.staff} · &quot;{s.reason}&quot;</span>)}
              </div>
            )}
          </section>
        ) : (
        <section className="bo-panel bo-lock">
          <h2><Lock size={13} /> Buka untuk bantuan</h2>
          <p className="text-sm">
            Tampil seperti Viewer: data orang yang masih hidup disamarkan. Hanya bisa dilihat, berlaku 30 menit, dan
            tercatat di log bersama alasannya.
          </p>
          {active ? (
            <Link href={`/staf/bantuan/${id}`} className="btn primary"><Eye size={15} /> Lanjutkan (sampai {dateTime(t.support.active_until)})</Link>
          ) : (
            <>
              <label htmlFor="sup-reason">Alasan</label>
              <input id="sup-reason" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="mis. Tiket dari pemilik: pohon tidak tampil" />
              <button className="primary" onClick={open} disabled={busy || reason.trim().length < 5}><Eye size={15} /> Buka sebagai Viewer</button>
            </>
          )}
          {t.support.recent.length > 0 && (
            <div className="bo-log">
              {t.support.recent.map((s, i) => <span key={i}>{dateTime(s.at)} · {s.staff} · "{s.reason}"</span>)}
            </div>
          )}
        </section>
        )}
      </div>

      {(t.payments.length > 0 || t.print_orders.length > 0) && (
        <section className="bo-panel">
          <h2>Pembayaran & pesanan</h2>
          <ul className="bo-list">
            {t.payments.map((p) => (
              <li key={`p${p.id}`}>
                <span className="bo-strong">{p.description}</span>
                <span className="muted">{p.order_id} · {date(p.created_at)}</span>
                <span className="num">{rupiah(p.amount)}</span>
                <StatusPill map={PAY_STATUS} status={p.status} />
              </li>
            ))}
            {t.print_orders.map((o) => (
              <li key={`o${o.id}`}>
                <span className="bo-strong">Cetak #{o.id} · {o.product_name} × {o.quantity}</span>
                <span className="muted">{o.city} · {date(o.created_at)}</span>
                <span className="num">{rupiah(o.amount)}</span>
                <StatusPill map={PRINT_STATUS} status={o.status} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
