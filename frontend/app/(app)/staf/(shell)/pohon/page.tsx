"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { staff, type Paged, type StaffTreeRow } from "@/lib/api";
import { ErrorNote, Filters, Head, Pager, PlanPill } from "@/components/staff/ui";
import { ago, n } from "@/lib/staff-format";

type F = "" | "paid" | "full" | "approval" | "away";

export default function TreesPage() {
  return <Suspense><Trees /></Suspense>;
}

/** /staf/pohon: every tree by size and activity. Names of the people inside
 * never appear here. */
function Trees() {
  const params = useSearchParams();
  const [filter, setFilter] = useState<F>((params.get("filter") as F) || "");
  const [sort, setSort] = useState<"new" | "people">("new");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<(Paged<StaffTreeRow> & { counts: Record<string, number> }) | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const t = setTimeout(() => {
      staff.trees({ q, filter, sort, page }).then(setData).catch((e) => setError(e.message));
    }, q ? 250 : 0);
    return () => clearTimeout(t);
  }, [q, filter, sort, page]);

  const c = data?.counts ?? {};
  return (
    <div className="st-page">
      <Head title="Pohon" subtitle="Ukuran dan aktivitas, tanpa isi" actions={<>
        <div className="st-seg" role="group" aria-label="Urutkan">
          <button className="sm" aria-pressed={sort === "new"} onClick={() => setSort("new")}>Terbaru</button>
          <button className="sm" aria-pressed={sort === "people"} onClick={() => setSort("people")}>Terbesar</button>
        </div>
      </>} />
      <ErrorNote error={error} />
      <div className="st-toolbar">
        <Filters label="Saring" value={filter} onChange={(f) => { setFilter(f); setPage(1); }} items={[
          ["", "Semua", c.all], ["paid", "Berbayar", c.paid], ["full", "Hampir batas Gratis", undefined],
          ["approval", "Mode persetujuan", c.approval], ["away", "Pemilik menghilang 60+ hari", c.away],
        ]} />
        <label className="st-search">
          <Search size={15} aria-hidden="true" />
          <input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Nama pohon atau pemilik" aria-label="Cari pohon" />
        </label>
      </div>
      {!data ? <p className="muted">Memuat…</p> : data.results.length === 0 ? (
        <p className="bo-empty">Tidak ada pohon yang cocok.</p>
      ) : (
        <div className="bo-table">
          <table>
            <thead><tr><th>Pohon</th><th>Pemilik</th><th className="r">Orang</th><th className="r">Anggota</th><th>Diubah</th><th>Paket</th></tr></thead>
            <tbody>
              {data.results.map((t) => {
                const full = t.max_people != null && (t.people ?? 0) >= t.max_people * 0.8;
                return (
                  <tr key={t.id}>
                    <td><Link href={`/staf/pohon/${t.id}`} className="bo-strong">{t.name}</Link><small>dibuat {ago(t.created_at)}</small></td>
                    <td><Link href={`/staf/pengguna/${t.owner.id}`}>{t.owner.name || t.owner.username}</Link></td>
                    <td className={`r num${full ? " bo-warn" : ""}`}>{n(t.people)}{t.max_people != null && <small>dari {n(t.max_people)}</small>}</td>
                    <td className="r num">{n(t.members)}</td>
                    <td>{ago(t.last_changed)}</td>
                    <td><PlanPill code={t.plan} name={t.plan_name} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {data && <Pager page={data.page} pages={data.pages} onPage={setPage} />}
    </div>
  );
}
