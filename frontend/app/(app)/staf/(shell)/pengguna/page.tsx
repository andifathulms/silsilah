"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Tag from "@/components/ui/Tag";
import Skeleton from "@/components/ui/states/Skeleton";
import { Cell, Empty, ErrorNote, Filters, Head, Pager, PlanPill, Row, SearchBox, Table } from "@/components/staff/ui";
import { staff, type Paged, type StaffUserRow } from "@/lib/api";
import { ago, n } from "@/lib/staff-format";

type F = "" | "owners" | "paying" | "inactive" | "staff";

/** /staf/pengguna: every account, searchable. */
export default function UsersPage() {
  const [filter, setFilter] = useState<F>("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<(Paged<StaffUserRow> & { counts: Record<string, number> }) | null>(null);
  const [error, setError] = useState<unknown>(null);

  const load = useCallback(() => {
    setError(null);
    staff.users({ q, filter, page }).then(setData).catch(setError);
  }, [q, filter, page]);
  useEffect(() => {
    const t = setTimeout(load, q ? 250 : 0);
    return () => clearTimeout(t);
  }, [load, q]);

  const c = data?.counts ?? {};
  return (
    <>
      <Head title="Pengguna" subtitle="Akun, cara masuk, pohon yang dimiliki dan diikuti" />
      <div className="bo-tools">
        <Filters label="Saring" value={filter} onChange={(f) => { setFilter(f); setPage(1); }} items={[
          ["", "Semua", c.all], ["owners", "Pemilik pohon", c.owners], ["paying", "Membayar", c.paying],
          ["inactive", "Tidak aktif 90 hari", undefined], ["staff", "Staf", c.staff],
        ]} />
        <SearchBox value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Cari nama atau email" label="Cari pengguna" />
      </div>
      {error ? (
        <ErrorNote error={error} onRetry={load} />
      ) : !data ? (
        <Skeleton height={320} radius="md" />
      ) : data.results.length === 0 ? (
        <Empty>Tidak ada pengguna yang cocok.</Empty>
      ) : (
        <Table columns={[
          { label: "Pengguna" }, { label: "Masuk lewat" }, { label: "Pohon" }, { label: "Terakhir aktif" }, { label: "Bergabung" },
          { label: "Paket" },
        ]}>
          {data.results.map((u) => (
            <Row key={u.id}>
              <Cell>
                <span className="bo-row">
                  <Link href={`/staf/pengguna/${u.id}`} className="bo-a is-strong">{u.name || u.username}</Link>
                  {!u.is_active && <Tag>Nonaktif</Tag>}
                  {u.is_staff && <Tag>Staf</Tag>}
                </span>
                <small>{u.username} · {u.email || "tanpa email"}</small>
              </Cell>
              <Cell label="Masuk lewat">{u.login === "google" ? "Google" : "Kata sandi"}</Cell>
              <Cell label="Pohon">{n(u.trees_owned)} milik{u.trees_joined ? ` · ${n(u.trees_joined)} ikut` : ""}</Cell>
              <Cell label="Terakhir aktif">{ago(u.last_seen_at)}</Cell>
              <Cell label="Bergabung">{ago(u.date_joined)}</Cell>
              <Cell label="Paket"><PlanPill name={u.plan.name} /></Cell>
            </Row>
          ))}
        </Table>
      )}
      {data && <Pager page={data.page} pages={data.pages} onPage={setPage} />}
    </>
  );
}
