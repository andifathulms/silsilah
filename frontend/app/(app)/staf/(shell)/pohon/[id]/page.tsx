"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Eye, Lock } from "lucide-react";
import Button from "@/components/ui/Button";
import Skeleton from "@/components/ui/states/Skeleton";
import SupportDialog from "@/components/staff/SupportDialog";
import {
  ErrorNote, Head, KpiTile, PAY_STATUS, PRINT_STATUS, Panel, PlanPill, StatusPill,
} from "@/components/staff/ui";
import { staff, type StaffTreeDetail } from "@/lib/api";
import { ago, bytes, date, dateTime, n, rupiah } from "@/lib/staff-format";

const KINSHIP: Record<string, string> = { umum: "Umum", jawa: "Jawa", sunda: "Sunda", batak: "Batak", minang: "Minang", bugis: "Bugis" };

/** "01.00 WIB" of a timestamp. */
const clockWib = (iso: string | null) => (iso ? dateTime(iso).split(", ").pop() ?? "" : "");

/** /staf/pohon/<id>: a tree's size, members, proposals and money. Seeing the people inside takes "Buka untuk
 *  bantuan". */
export default function TreeDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number(use(params).id);
  const [t, setT] = useState<StaffTreeDetail | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [asking, setAsking] = useState(false);

  const load = useCallback(() => {
    setError(null);
    staff.tree(id).then(setT).catch(setError);
  }, [id]);
  useEffect(load, [load]);

  if (!t)
    return (
      <>
        <Crumb />
        {error ? <ErrorNote error={error} onRetry={load} /> : <Skeleton height={320} radius="md" />}
      </>
    );
  const active = !!t.support.active_until && Date.parse(t.support.active_until) > Date.now();
  const recent = t.support.recent.length > 0 && (
    <ul className="bo-log" aria-label="Sesi terakhir">
      {t.support.recent.map((s, i) => <li key={i}>{dateTime(s.at)} · {s.staff} · “{s.reason}”</li>)}
    </ul>
  );

  return (
    <>
      <Crumb />
      <Head
        title={t.name}
        subtitle={`milik ${t.owner.name || t.owner.username} · dibuat ${date(t.created_at)}`}
        actions={<PlanPill name={t.plan_name} />}
      />

      <dl className="bo-kpis">
        <KpiTile label="Orang" value={n(t.people)} note={t.max_people ? `batas ${n(t.max_people)}` : "tanpa batas"} />
        <KpiTile label="Generasi" value={n(t.generations)} note={`${n(t.relationships)} hubungan`} />
        <KpiTile label="Anggota" value={n(t.members)} note={`${n(t.roles.editor)} Kontributor · ${n(t.roles.viewer)} Pembaca`} />
        <KpiTile label="Penyimpanan" value={bytes(t.storage_bytes)} note="foto, dokumen, rekaman" />
      </dl>

      <div className="bo-grid2">
        <Panel title="Detail">
          <dl className="bo-facts">
            <div><dt>Pemilik</dt><dd className="bo-row"><Link href={`/staf/pengguna/${t.owner.id}`} className="bo-a">{t.owner.name || t.owner.username}</Link><span>{t.owner_email || "tanpa email"}</span></dd></div>
            <div><dt>Admin cadangan</dt><dd>{t.backup_owner ?? "belum ada"}</dd></div>
            <div><dt>Pemilik terakhir aktif</dt><dd>{ago(t.owner_last_seen_at)}</dd></div>
            <div><dt>Terakhir diubah</dt><dd>{ago(t.last_changed)}</dd></div>
            <div><dt>Persetujuan</dt><dd>{t.approval_mode === "contributors" ? "Usulan Kontributor perlu disetujui" : "Kontributor langsung menulis"}</dd></div>
            <div><dt>Usulan</dt><dd>{n(t.proposals.pending)} menunggu · {n(t.proposals.total)} total</dd></div>
            <div><dt>Undangan & tautan</dt><dd>{n(t.invitations_open)} undangan aktif · {n(t.share_links)} tautan berbagi</dd></div>
            <div><dt>Istilah kerabat</dt><dd>{KINSHIP[t.kinship_style] ?? t.kinship_style}</dd></div>
            <div><dt>Paket</dt><dd>{t.plan_name}{t.plan_expires_at && `, berakhir ${date(t.plan_expires_at)}`}</dd></div>
            {!t.can_view_full && (
              <div><dt>Nama orang</dt><dd className="bo-row"><Lock size={16} aria-hidden /> disembunyikan</dd></div>
            )}
          </dl>
        </Panel>

        {t.can_view_full ? (
          <Panel title="Pohon lengkap" icon={Eye}>
            <p>
              Sebagai superadmin Anda bisa melihat seluruh pohon ini apa adanya, termasuk data orang yang masih hidup.
              Hanya bisa dilihat, dan tercatat di log.
            </p>
            <span><Button variant="filled" href={`/staf/bantuan/${id}`} icon={Eye}>Lihat pohon lengkap</Button></span>
            {recent}
          </Panel>
        ) : (
          <Panel title="Buka untuk bantuan" icon={Lock}>
            <p>
              Tampil seperti Pembaca: data orang yang masih hidup disamarkan. Hanya bisa dilihat, berlaku 30 menit, dan
              tercatat di log bersama alasannya.
            </p>
            <span>
              {active ? (
                <Button variant="filled" href={`/staf/bantuan/${id}`} icon={Eye}>
                  Lanjutkan (sampai {clockWib(t.support.active_until)})
                </Button>
              ) : (
                <Button variant="filled" icon={Lock} onClick={() => setAsking(true)}>Buka untuk bantuan</Button>
              )}
            </span>
            {recent}
          </Panel>
        )}
      </div>

      {(t.payments.length > 0 || t.print_orders.length > 0) && (
        <Panel title="Pembayaran & pesanan">
          <ul className="bo-list">
            {t.payments.map((p) => (
              <li key={`p${p.id}`}>
                <span>{p.description}</span>
                <span className="bo-small">{p.order_id} · {date(p.created_at)}</span>
                <span>{rupiah(p.amount)}</span>
                <StatusPill map={PAY_STATUS} status={p.status} />
              </li>
            ))}
            {t.print_orders.map((o) => (
              <li key={`o${o.id}`}>
                <span>Cetak #{o.id} · {o.product_name} × {o.quantity}</span>
                <span className="bo-small">{o.city} · {date(o.created_at)}</span>
                <span>{rupiah(o.amount)}</span>
                <StatusPill map={PRINT_STATUS} status={o.status} />
              </li>
            ))}
          </ul>
        </Panel>
      )}
      <SupportDialog tree={{ id, name: t.name }} open={asking} onClose={() => setAsking(false)} />
    </>
  );
}

function Crumb() {
  return <Link href="/staf/pohon" className="bo-a bo-crumb"><ArrowLeft size={20} aria-hidden /> Semua pohon</Link>;
}
