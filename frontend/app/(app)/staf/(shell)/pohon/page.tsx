"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Clock, Lock } from "lucide-react";
import SegmentedControl from "@/components/ui/SegmentedControl";
import Skeleton from "@/components/ui/states/Skeleton";
import { Cell, Empty, ErrorNote, Filters, Head, Pager, PlanPill, Row, SearchBox, Table } from "@/components/staff/ui";
import { staff, type Paged, type StaffTreeRow } from "@/lib/api";
import { ago, n } from "@/lib/staff-format";

type F = "" | "paid" | "full" | "approval" | "away";
type Sort = "new" | "people";

export default function TreesPage() {
  return <Suspense><Trees /></Suspense>;
}

/** /staf/pohon: every tree by size and activity. Names of the people inside never appear here. */
function Trees() {
  const params = useSearchParams();
  const [filter, setFilter] = useState<F>((params.get("filter") as F) || "");
  const [sort, setSort] = useState<Sort>("new");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<(Paged<StaffTreeRow> & { counts: Record<string, number> }) | null>(null);
  const [error, setError] = useState<unknown>(null);

  const load = useCallback(() => {
    setError(null);
    staff.trees({ q, filter, sort, page }).then(setData).catch(setError);
  }, [q, filter, sort, page]);
  useEffect(() => {
    const t = setTimeout(load, q ? 250 : 0);
    return () => clearTimeout(t);
  }, [load, q]);

  const c = data?.counts ?? {};
  return (
    <>
      <Head
        title="Pohon"
        subtitle="Ukuran dan aktivitas, tanpa isi"
        actions={
          <SegmentedControl<Sort>
            label="Urutkan"
            options={[{ value: "new", label: "Terbaru" }, { value: "people", label: "Terbesar" }]}
            value={sort}
            onChange={(s) => { setSort(s); setPage(1); }}
          />
        }
      />
      <div className="bo-tools">
        <Filters label="Saring" value={filter} onChange={(f) => { setFilter(f); setPage(1); }} items={[
          ["", "Semua", c.all], ["paid", "Berbayar", c.paid], ["full", "Hampir batas Gratis", undefined],
          ["approval", "Mode persetujuan", c.approval], ["away", "Pemilik menghilang 60+ hari", c.away],
        ]} />
        <SearchBox value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Cari nama pohon atau pemilik" label="Cari pohon" />
      </div>
      {error ? (
        <ErrorNote error={error} onRetry={load} />
      ) : !data ? (
        <Skeleton height={320} radius="md" />
      ) : data.results.length === 0 ? (
        <Empty>Tidak ada pohon yang cocok.</Empty>
      ) : (
        <Table columns={[
          { label: "Pohon" }, { label: "Pemilik" }, { label: "Orang", align: "right" }, { label: "Anggota", align: "right" },
          { label: "Diubah" }, { label: "Paket" },
        ]}>
          {data.results.map((t) => (
            <Row key={t.id}>
              <Cell>
                <Link href={`/staf/pohon/${t.id}`} className="bo-a is-strong">{t.name}</Link>
                <small>dibuat {ago(t.created_at)}</small>
              </Cell>
              <Cell label="Pemilik"><Link href={`/staf/pengguna/${t.owner.id}`} className="bo-a">{t.owner.name || t.owner.username}</Link></Cell>
              <Cell label="Orang" align="right"><People t={t} /></Cell>
              <Cell label="Anggota" align="right">{n(t.members)}</Cell>
              <Cell label="Diubah">{ago(t.last_changed)}</Cell>
              <Cell label="Paket"><PlanPill name={t.plan_name} /></Cell>
            </Row>
          ))}
        </Table>
      )}
      {data && <Pager page={data.page} pages={data.pages} onPage={setPage} />}
    </>
  );
}

/** "12" with "dari 50" under it; near or at the limit in words with an icon, never red (DECISIONS §11.10). */
function People({ t }: { t: StaffTreeRow }) {
  const people = t.people ?? 0;
  const max = t.max_people;
  const full = max != null && people >= max;
  const near = max != null && !full && people >= max * 0.8;
  return (
    <>
      {n(t.people)}
      {max != null && <small>dari {n(max)}</small>}
      {(near || full) && (
        <small className="bo-limit">
          {full ? <Lock size={16} aria-hidden /> : <Clock size={16} aria-hidden />}
          {full ? "Penuh" : "Hampir penuh"}
        </small>
      )}
    </>
  );
}
