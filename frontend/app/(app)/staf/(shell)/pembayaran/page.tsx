"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Button from "@/components/ui/Button";
import Skeleton from "@/components/ui/states/Skeleton";
import {
  ActionDialog, Cell, Empty, ErrorNote, Filters, Head, Pager, Panel, Row, SearchBox, Table,
} from "@/components/staff/ui";
import { staff, type Paged, type StaffPayment } from "@/lib/api";
import { ago, dateTime, rupiah } from "@/lib/staff-format";

type S = "pending" | "paid" | "failed";
type Data = Paged<StaffPayment> & { counts: Record<string, number>; revenue: { days: number; total: number; by_product: [string, number][] } };

const PROVIDER: Record<string, string> = { manual: "transfer bank", midtrans: "Midtrans", gift: "hadiah staf" };

/** /staf/pembayaran: confirm bank transfers (the same idempotent mark_paid as before), see what was paid, and revenue
 *  per product. */
export default function PaymentsPage() {
  const [st, setSt] = useState<S>("pending");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [acting, setActing] = useState<{ p: StaffPayment; mode: "paid" | "failed" } | null>(null);

  const load = useCallback(() => {
    setError(null);
    staff.payments({ status: st, q, page }).then(setData).catch(setError);
  }, [st, q, page]);
  useEffect(() => {
    const t = setTimeout(load, q ? 250 : 0);
    return () => clearTimeout(t);
  }, [load, q]);

  const c = data?.counts ?? {};
  return (
    <>
      <Head
        title="Pembayaran"
        subtitle="Transfer manual dikonfirmasi di sini"
        actions={
          data && (
            <div className="bo-revenue">
              <p className="bo-small">Pendapatan {data.revenue.days} hari</p>
              <p className="bo-stat">{rupiah(data.revenue.total)}</p>
            </div>
          )
        }
      />
      <div className="bo-tools">
        <Filters label="Status" value={st} onChange={(s) => { setSt(s); setPage(1); }} items={[
          ["pending", "Menunggu", c.pending], ["paid", "Lunas", c.paid], ["failed", "Gagal / kedaluwarsa", c.failed],
        ]} />
        <SearchBox value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Cari order, pohon, pembayar" label="Cari pembayaran" />
      </div>
      {error ? (
        <ErrorNote error={error} onRetry={load} />
      ) : !data ? (
        <Skeleton height={320} radius="md" />
      ) : data.results.length === 0 ? (
        <Empty>{st === "pending" ? "Tidak ada pembayaran yang menunggu." : "Belum ada."}</Empty>
      ) : (
        <Table columns={[
          { label: "Order" }, { label: "Pohon" }, { label: "Untuk" }, { label: "Jumlah", align: "right" }, { label: "Waktu" },
          { label: "Tindakan", hidden: true },
        ]}>
          {data.results.map((p) => (
            <Row key={p.id}>
              <Cell>
                <span className="bo-strong">{p.order_id}</span>
                <small>{PROVIDER[p.provider] ?? p.provider}{p.payer_name && ` · ${p.payer_name}`}</small>
              </Cell>
              <Cell label="Pohon"><Link href={`/staf/pohon/${p.tree.id}`} className="bo-a">{p.tree.name}</Link></Cell>
              <Cell label="Untuk">
                {p.description}
                {p.patungan && <small>patungan · {rupiah(p.patungan.raised)} dari {rupiah(p.patungan.target)}</small>}
              </Cell>
              <Cell label="Jumlah" align="right">{rupiah(p.amount)}</Cell>
              <Cell label="Waktu">
                {p.status === "paid" ? dateTime(p.paid_at) : ago(p.created_at)}
                {p.confirmed_by && <small>oleh {p.confirmed_by}{p.reference && ` · ${p.reference}`}</small>}
              </Cell>
              <Cell>
                {p.status === "pending" && (
                  <div className="bo-row">
                    <Button size={40} onClick={() => setActing({ p, mode: "paid" })}>Tandai lunas</Button>
                    <Button size={40} onClick={() => setActing({ p, mode: "failed" })}>Tandai gagal</Button>
                  </div>
                )}
              </Cell>
            </Row>
          ))}
        </Table>
      )}
      {data && <Pager page={data.page} pages={data.pages} onPage={setPage} />}
      {data && data.revenue.by_product.length > 0 && (
        <Panel title={`Pendapatan per produk, ${data.revenue.days} hari`}>
          <dl className="bo-facts">
            {data.revenue.by_product.map(([name, amount]) => <div key={name}><dt>{name}</dt><dd>{rupiah(amount)}</dd></div>)}
          </dl>
        </Panel>
      )}
      {acting &&
        (acting.mode === "paid" ? (
          <ActionDialog
            open
            onClose={() => setActing(null)}
            title={`Tandai ${acting.p.order_id} lunas`}
            note={`${rupiah(acting.p.amount)} · ${acting.p.tree.name}`}
            label="Referensi transfer"
            placeholder="mis. BCA 12/3 a.n. Rina"
            min={3}
            why="Tulis referensinya, minimal 3 huruf."
            action="Konfirmasi lunas"
            onSubmit={async (reference) => {
              await staff.paymentAction(acting.p.id, { action: "mark_paid", reference });
              setActing(null);
              load();
            }}
          />
        ) : (
          <ActionDialog
            open
            onClose={() => setActing(null)}
            title={`Tandai ${acting.p.order_id} gagal`}
            label="Alasan"
            min={3}
            why="Tulis alasannya, minimal 3 huruf."
            action="Tandai gagal"
            danger
            onSubmit={async (reason) => {
              await staff.paymentAction(acting.p.id, { action: "mark_failed", reason });
              setActing(null);
              load();
            }}
          />
        ))}
    </>
  );
}
