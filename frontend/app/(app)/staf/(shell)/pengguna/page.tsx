"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { staff, type Paged, type StaffUserRow } from "@/lib/api";
import { ErrorNote, Filters, Head, Pager, PlanPill } from "@/components/staff/ui";
import { ago, n } from "@/lib/staff-format";

type F = "" | "owners" | "paying" | "inactive" | "staff";

/** /staf/pengguna: every account, searchable. */
export default function UsersPage() {
  const [filter, setFilter] = useState<F>("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<(Paged<StaffUserRow> & { counts: Record<string, number> }) | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const t = setTimeout(() => {
      staff.users({ q, filter, page }).then(setData).catch((e) => setError(e.message));
    }, q ? 250 : 0);
    return () => clearTimeout(t);
  }, [q, filter, page]);

  const c = data?.counts ?? {};
  return (
    <div className="st-page">
      <Head title="Pengguna" subtitle="Akun, cara masuk, pohon yang dimiliki dan diikuti" />
      <ErrorNote error={error} />
      <div className="st-toolbar">
        <Filters label="Saring" value={filter} onChange={(f) => { setFilter(f); setPage(1); }} items={[
          ["", "Semua", c.all], ["owners", "Pemilik pohon", c.owners], ["paying", "Membayar", c.paying],
          ["inactive", "Tidak aktif 90 hari", undefined], ["staff", "Staf", c.staff],
        ]} />
        <label className="st-search">
          <Search size={15} aria-hidden="true" />
          <input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Nama, username atau email" aria-label="Cari pengguna" />
        </label>
      </div>
      {!data ? <p className="muted">Memuat…</p> : data.results.length === 0 ? (
        <p className="bo-empty">Tidak ada pengguna yang cocok.</p>
      ) : (
        <div className="bo-table">
          <table>
            <thead><tr><th>Pengguna</th><th>Masuk lewat</th><th>Pohon</th><th>Terakhir aktif</th><th>Bergabung</th><th>Paket</th></tr></thead>
            <tbody>
              {data.results.map((u) => (
                <tr key={u.id}>
                  <td>
                    <Link href={`/staf/pengguna/${u.id}`} className="bo-strong">{u.name || u.username}</Link>
                    {!u.is_active && <span className="bo-pill bad">nonaktif</span>}
                    {u.is_staff && <span className="bo-pill">staf</span>}
                    <small>{u.username !== (u.name || u.username) ? `${u.username} · ` : ""}{u.email || "tanpa email"}</small>
                  </td>
                  <td>{u.login === "google" ? "Google" : "Kata sandi"}</td>
                  <td className="num">{n(u.trees_owned)} milik{u.trees_joined ? ` · ${n(u.trees_joined)} ikut` : ""}</td>
                  <td>{ago(u.last_seen_at)}</td>
                  <td>{ago(u.date_joined)}</td>
                  <td><PlanPill code={u.plan.code} name={u.plan.name} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data && <Pager page={data.page} pages={data.pages} onPage={setPage} />}
    </div>
  );
}
