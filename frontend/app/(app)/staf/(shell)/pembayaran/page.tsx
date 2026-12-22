"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { ApiError, staff, type Paged, type StaffPayment } from "@/lib/api";
import { ErrorNote, Filters, Head, Pager } from "@/components/staff/ui";
import { ago, dateTime, n, rupiah } from "@/lib/staff-format";

type S = "pending" | "paid" | "failed";
type Data = Paged<StaffPayment> & { counts: Record<string, number>; revenue: { days: number; total: number; by_product: [string, number][] } };

const PROVIDER: Record<string, string> = { manual: "transfer bank", midtrans: "Midtrans", gift: "hadiah staf" };

/** /staf/pembayaran: confirm bank transfers (the same idempotent mark_paid
 * as before), see what was paid, and revenue per product. */
export default function PaymentsPage() {
  const [st, setSt] = useState<S>("pending");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    staff.payments({ status: st, q, page }).then(setData).catch((e) => setError(e.message));
  }, [st, q, page]);
  useEffect(() => {
    const t = setTimeout(load, q ? 250 : 0);
    return () => clearTimeout(t);
  }, [load, q]);

  const c = data?.counts ?? {};
  return (
    <div className="st-page">
      <Head title="Pembayaran" subtitle="Transfer manual dikonfirmasi di sini" actions={<>
        {data && (
          <div className="bo-revenue">
            <span className="muted text-xs">Pendapatan {data.revenue.days} hari</span>
            <strong className="num">{rupiah(data.revenue.total)}</strong>
          </div>
        )}
      </>} />
      <ErrorNote error={error} />
      <div className="st-toolbar">
        <Filters label="Status" value={st} onChange={(s) => { setSt(s); setPage(1); }} items={[
          ["pending", "Menunggu", c.pending], ["paid", "Lunas", c.paid], ["failed", "Gagal / kedaluwarsa", c.failed],
        ]} />
        <label className="st-search">
          <Search size={15} aria-hidden="true" />
          <input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Order, pohon, atau pembayar" aria-label="Cari pembayaran" />
        </label>
      </div>
      {!data ? <p className="muted">Memuat…</p> : data.results.length === 0 ? (
        <p className="bo-empty">{st === "pending" ? "Tidak ada pembayaran yang menunggu." : "Belum ada."}</p>
      ) : (
        <div className="bo-table">
          <table>
            <thead><tr><th>Order</th><th>Pohon</th><th>Untuk</th><th className="r">Jumlah</th><th>Waktu</th><th></th></tr></thead>
            <tbody>
              {data.results.map((p) => <Row key={p.id} p={p} onDone={load} />)}
            </tbody>
          </table>
        </div>
      )}
      {data && <Pager page={data.page} pages={data.pages} onPage={setPage} />}
      {data && data.revenue.by_product.length > 0 && (
        <section className="bo-panel">
          <h2>Pendapatan per produk, {data.revenue.days} hari</h2>
          <dl className="bo-facts">
            {data.revenue.by_product.map(([name, amount]) => <div key={name}><dt>{name}</dt><dd className="num">{rupiah(amount)}</dd></div>)}
          </dl>
        </section>
      )}
    </div>
  );
}

function Row({ p, onDone }: { p: StaffPayment; onDone: () => void }) {
  const [mode, setMode] = useState<null | "paid" | "failed">(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit() {
    setBusy(true);
    setError("");
    try {
      await staff.paymentAction(p.id, mode === "paid" ? { action: "mark_paid", reference: text } : { action: "mark_failed", reason: text });
      onDone();
    } catch (e) {
      setError(e instanceof ApiError ? Object.values((e.data as Record<string, string>) ?? {}).join(" ") || e.message : "Gagal.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <tr>
      <td className="num">{p.order_id}<small>{PROVIDER[p.provider] ?? p.provider}{p.payer_name && ` · ${p.payer_name}`}</small></td>
      <td><Link href={`/staf/pohon/${p.tree.id}`}>{p.tree.name}</Link></td>
      <td>{p.description}{p.patungan && <small>patungan · {rupiah(p.patungan.raised)} dari {rupiah(p.patungan.target)}</small>}</td>
      <td className="r num">{rupiah(p.amount)}</td>
      <td>{p.status === "paid" ? dateTime(p.paid_at) : ago(p.created_at)}
        {p.confirmed_by && <small>oleh {p.confirmed_by}{p.reference && ` · ${p.reference}`}</small>}
      </td>
      <td className="bo-actions">
        {p.status === "pending" && (mode ? (
          <div className="bo-inline">
            <input value={text} onChange={(e) => setText(e.target.value)} autoFocus aria-label={mode === "paid" ? "Referensi transfer" : "Alasan"}
              placeholder={mode === "paid" ? "Ref. transfer, mis. BCA 12/3 a.n. Rina" : "Alasan"} />
            <button className={mode === "paid" ? "primary sm" : "danger sm"} disabled={busy || text.trim().length < 3} onClick={submit}>
              {mode === "paid" ? "Konfirmasi lunas" : "Tandai gagal"}
            </button>
            <button className="ghost sm" onClick={() => setMode(null)}>Batal</button>
            {error && <span className="st-err">{error}</span>}
          </div>
        ) : (
          <div className="bo-row">
            <button className="primary sm" onClick={() => setMode("paid")}>Tandai lunas</button>
            <button className="ghost sm" onClick={() => setMode("failed")}>Gagal</button>
          </div>
        ))}
      </td>
    </tr>
  );
}
