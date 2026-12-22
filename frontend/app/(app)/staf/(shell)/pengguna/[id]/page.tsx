"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import Button from "@/components/ui/Button";
import Tag from "@/components/ui/Tag";
import Skeleton from "@/components/ui/states/Skeleton";
import {
  ActionDialog, ErrorNote, Head, PAY_STATUS, Panel, PlanPill, StatusPill, useStaffUser,
} from "@/components/staff/ui";
import { staff, type StaffUserDetail } from "@/lib/api";
import { ago, date, dateTime, n, rupiah } from "@/lib/staff-format";

const ROLE: Record<string, string> = { owner: "Pemilik", editor: "Kontributor", viewer: "Pembaca" };

type Change = { body: { is_active?: boolean; is_staff?: boolean }; action: string; note?: string; danger?: boolean };

/** /staf/pengguna/<id>: one account. Superadmins can deactivate it or make it staff, with a reason that goes into
 *  the log. */
export default function UserDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number(use(params).id);
  const me = useStaffUser();
  const [u, setU] = useState<StaffUserDetail | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [change, setChange] = useState<Change | null>(null);

  const load = useCallback(() => {
    setError(null);
    staff.user(id).then(setU).catch(setError);
  }, [id]);
  useEffect(load, [load]);

  if (!u)
    return (
      <>
        <Crumb />
        {error ? <ErrorNote error={error} onRetry={load} /> : <Skeleton height={320} radius="md" />}
      </>
    );
  const self = me?.id === u.id;
  const name = u.name || u.username;

  return (
    <>
      <Crumb />
      <Head
        title={name}
        subtitle={`${u.username} · ${u.email || "tanpa email"} · masuk lewat ${u.login === "google" ? "Google" : "kata sandi"}`}
        actions={
          <span className="bo-row">
            {!u.is_active && <Tag>Nonaktif</Tag>}
            {u.is_superuser ? <Tag>Superadmin</Tag> : u.is_staff ? <Tag>Staf</Tag> : null}
            <PlanPill name={u.plan.name} />
          </span>
        }
      />

      <div className="bo-grid2">
        <Panel title="Akun">
          <dl className="bo-facts">
            <div><dt>Bergabung</dt><dd>{date(u.date_joined)} ({ago(u.date_joined)})</dd></div>
            <div><dt>Terakhir aktif</dt><dd>{ago(u.last_seen_at)}</dd></div>
            <div><dt>Pohon</dt><dd>{n(u.trees_owned)} milik · {n(u.trees_joined)} ikut</dd></div>
          </dl>
        </Panel>
        <Panel title="Tindakan">
          {!me?.is_superuser ? (
            <p className="bo-small">Hanya superadmin yang bisa mengubah akun.</p>
          ) : self ? (
            <p className="bo-small">Ini akun Anda sendiri.</p>
          ) : (
            <div className="bo-row">
              <Button
                size={40}
                onClick={() =>
                  setChange(
                    u.is_active
                      ? { body: { is_active: false }, action: "Nonaktifkan akun", note: "Akun keluar dari semua perangkat.", danger: true }
                      : { body: { is_active: true }, action: "Aktifkan lagi" }
                  )
                }
              >
                {u.is_active ? "Nonaktifkan akun" : "Aktifkan lagi"}
              </Button>
              <Button
                size={40}
                onClick={() =>
                  setChange(
                    u.is_staff
                      ? { body: { is_staff: false }, action: "Cabut akses staf", danger: true }
                      : { body: { is_staff: true }, action: "Jadikan staf" }
                  )
                }
              >
                {u.is_staff ? "Cabut akses staf" : "Jadikan staf"}
              </Button>
            </div>
          )}
        </Panel>
      </div>

      <Panel title="Pohon milik">
        {u.owned.length === 0 ? (
          <p className="bo-small">Belum membuat pohon.</p>
        ) : (
          <ul className="bo-list">
            {u.owned.map((t) => (
              <li key={t.id}>
                <Link href={`/staf/pohon/${t.id}`} className="bo-a is-strong">{t.name}</Link>
                <span className="bo-small">{n(t.people)} orang</span>
                <PlanPill name={t.plan_name} />
              </li>
            ))}
          </ul>
        )}
      </Panel>

      {u.memberships.length > 0 && (
        <Panel title="Ikut di pohon lain">
          <ul className="bo-list">
            {u.memberships.map((m) => (
              <li key={m.tree.id}>
                <Link href={`/staf/pohon/${m.tree.id}`} className="bo-a is-strong">{m.tree.name}</Link>
                <span className="bo-small">milik {m.tree.owner}</span>
                <Tag>{ROLE[m.role] ?? m.role}</Tag>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      {u.payments.length > 0 && (
        <Panel title="Pembayaran">
          <ul className="bo-list">
            {u.payments.map((p) => (
              <li key={p.id}>
                <span>{p.description}</span>
                <span className="bo-small">{p.tree.name} · {date(p.created_at)}</span>
                <span>{rupiah(p.amount)}</span>
                <StatusPill map={PAY_STATUS} status={p.status} />
              </li>
            ))}
          </ul>
        </Panel>
      )}

      {u.actions.length > 0 && (
        <Panel title="Log untuk akun ini">
          <ul className="bo-log">
            {u.actions.map((a) => (
              <li key={a.id}>{dateTime(a.at)} · {a.actor} · {a.summary}{a.reason && ` · “${a.reason}”`}</li>
            ))}
          </ul>
        </Panel>
      )}

      {change && (
        <ActionDialog
          open
          onClose={() => setChange(null)}
          title={`${change.action === "Nonaktifkan akun" ? "Nonaktifkan" : change.action} ${name}?`}
          note={change.note}
          label="Alasan"
          placeholder="Tercatat di log"
          min={5}
          why="Tulis alasannya, minimal 5 huruf."
          action={change.action}
          danger={change.danger}
          onSubmit={async (reason) => {
            setU(await staff.updateUser(id, { ...change.body, reason }));
            setChange(null);
          }}
        />
      )}
    </>
  );
}

function Crumb() {
  return (
    <Link href="/staf/pengguna" className="bo-a bo-crumb"><ArrowLeft size={20} aria-hidden /> Semua pengguna</Link>
  );
}
