"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ApiError, staff, type StaffUserDetail } from "@/lib/api";
import { ErrorNote, Head, PlanPill, useStaffUser, PAY_STATUS, PRINT_STATUS, StatusPill } from "@/components/staff/ui";
import { ago, date, dateTime, n, rupiah } from "@/lib/staff-format";

const ROLE: Record<string, string> = { owner: "Pemilik", editor: "Editor", viewer: "Viewer" };

/** /staf/pengguna/<id>: one account. Superadmins can deactivate it or make
 * it staff, with a reason that goes into the log. */
export default function UserDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number(use(params).id);
  const me = useStaffUser();
  const [u, setU] = useState<StaffUserDetail | null>(null);
  const [error, setError] = useState("");
  const [change, setChange] = useState<null | { is_active?: boolean; is_staff?: boolean; label: string }>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    staff.user(id).then(setU).catch((e) => setError(e.message));
  }, [id]);

  async function apply() {
    if (!change) return;
    setBusy(true);
    setError("");
    try {
      const { label: _label, ...body } = change;
      setU(await staff.updateUser(id, { ...body, reason }));
      setChange(null);
      setReason("");
    } catch (e) {
      setError(e instanceof ApiError ? Object.values((e.data as Record<string, string>) ?? {}).join(" ") || e.message : "Gagal.");
    } finally {
      setBusy(false);
    }
  }

  if (!u) return <div className="st-page"><ErrorNote error={error} />{!error && <p className="muted">Memuat…</p>}</div>;
  const self = me?.id === u.id;

  return (
    <div className="st-page">
      <Link href="/staf/pengguna" className="st-crumb bo-crumb"><ArrowLeft size={14} /> Semua pengguna</Link>
      <Head title={u.name || u.username} subtitle={`${u.username} · ${u.email || "tanpa email"} · masuk lewat ${u.login === "google" ? "Google" : "kata sandi"}`} actions={<>
        {!u.is_active && <span className="bo-pill bad">Nonaktif</span>}
        {u.is_superuser ? <span className="bo-pill gold">Superadmin</span> : u.is_staff ? <span className="bo-pill">Staf</span> : null}
        <PlanPill code={u.plan.code} name={u.plan.name} />
      </>} />
      <ErrorNote error={error} />

      <div className="bo-grid2">
        <section className="bo-panel">
          <h2>Akun</h2>
          <dl className="bo-facts">
            <div><dt>Bergabung</dt><dd>{date(u.date_joined)} ({ago(u.date_joined)})</dd></div>
            <div><dt>Terakhir aktif</dt><dd>{ago(u.last_seen_at)}</dd></div>
            <div><dt>Pohon</dt><dd className="num">{n(u.trees_owned)} milik · {n(u.trees_joined)} ikut</dd></div>
          </dl>
        </section>
        <section className="bo-panel">
          <h2>Tindakan</h2>
          {!me?.is_superuser ? (
            <p className="muted text-sm">Hanya superadmin yang bisa mengubah akun.</p>
          ) : self ? (
            <p className="muted text-sm">Ini akun Anda sendiri.</p>
          ) : change ? (
            <div className="bo-form">
              <label htmlFor="u-reason">Alasan: {change.label}</label>
              <input id="u-reason" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Tercatat di log" autoFocus />
              <div className="bo-row">
                <button className="primary sm" onClick={apply} disabled={busy || reason.trim().length < 5}>Simpan</button>
                <button className="ghost sm" onClick={() => setChange(null)}>Batal</button>
              </div>
            </div>
          ) : (
            <div className="bo-row">
              <button className={`sm${u.is_active ? " danger" : ""}`} onClick={() => setChange({ is_active: !u.is_active, label: u.is_active ? "nonaktifkan (keluar dari semua perangkat)" : "aktifkan lagi" })}>
                {u.is_active ? "Nonaktifkan akun" : "Aktifkan lagi"}
              </button>
              <button className="sm" onClick={() => setChange({ is_staff: !u.is_staff, label: u.is_staff ? "cabut akses staf" : "jadikan staf" })}>
                {u.is_staff ? "Cabut akses staf" : "Jadikan staf"}
              </button>
            </div>
          )}
        </section>
      </div>

      <section className="bo-panel">
        <h2>Pohon milik</h2>
        {u.owned.length === 0 ? <p className="muted text-sm">Belum membuat pohon.</p> : (
          <ul className="bo-list">
            {u.owned.map((t) => (
              <li key={t.id}>
                <Link href={`/staf/pohon/${t.id}`} className="bo-strong">{t.name}</Link>
                <span className="muted num">{n(t.people)} orang</span>
                <PlanPill code={t.plan} name={t.plan_name} />
              </li>
            ))}
          </ul>
        )}
      </section>

      {u.memberships.length > 0 && (
        <section className="bo-panel">
          <h2>Ikut di pohon lain</h2>
          <ul className="bo-list">
            {u.memberships.map((m) => (
              <li key={m.tree.id}>
                <Link href={`/staf/pohon/${m.tree.id}`} className="bo-strong">{m.tree.name}</Link>
                <span className="muted">milik {m.tree.owner}</span>
                <span className="bo-pill grey">{ROLE[m.role] ?? m.role}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {u.payments.length > 0 && (
        <section className="bo-panel">
          <h2>Pembayaran</h2>
          <ul className="bo-list">
            {u.payments.map((p) => (
              <li key={p.id}>
                <span className="bo-strong">{p.description}</span>
                <span className="muted">{p.tree.name} · {date(p.created_at)}</span>
                <span className="num">{rupiah(p.amount)}</span>
                <StatusPill map={PAY_STATUS} status={p.status} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {u.actions.length > 0 && (
        <section className="bo-panel">
          <h2>Log untuk akun ini</h2>
          <div className="bo-log">
            {u.actions.map((a) => <span key={a.id}>{dateTime(a.at)} · {a.actor} · {a.summary}{a.reason && ` · "${a.reason}"`}</span>)}
          </div>
        </section>
      )}
    </div>
  );
}
