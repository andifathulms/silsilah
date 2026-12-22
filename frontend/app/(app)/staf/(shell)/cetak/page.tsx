"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ApiError, staff, type Paged, type StaffPrint } from "@/lib/api";
import { ErrorNote, Filters, Head, Pager } from "@/components/staff/ui";
import { date, dateTime, rupiah } from "@/lib/staff-format";

type S = StaffPrint["status"];
const LABEL: Record<S, string> = {
  awaiting_payment: "Menunggu bayar", paid: "Siap produksi", in_production: "Produksi", shipped: "Terkirim", cancelled: "Batal",
};

/** /staf/cetak: printed posters and books from paid to shipped. Shipping
 * emails the buyer the tracking number. */
export default function PrintsPage() {
  const [st, setSt] = useState<S>("paid");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<(Paged<StaffPrint> & { counts: Record<string, number> }) | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    staff.prints({ status: st, page }).then(setData).catch((e) => setError(e.message));
  }, [st, page]);
  useEffect(load, [load]);

  const c = data?.counts ?? {};
  return (
    <div className="st-page">
      <Head title="Pesanan cetak" subtitle="Dari bayar sampai terkirim" />
      <ErrorNote error={error} />
      <Filters label="Status" value={st} onChange={(s) => { setSt(s); setPage(1); }}
        items={(Object.keys(LABEL) as S[]).map((k) => [k, LABEL[k], c[k]])} />
      {!data ? <p className="muted">Memuat…</p> : data.results.length === 0 ? (
        <p className="bo-empty">Tidak ada pesanan dengan status ini.</p>
      ) : (
        <div className="bo-cards">
          {data.results.map((o) => <Order key={o.id} o={o} onDone={load} />)}
        </div>
      )}
      {data && <Pager page={data.page} pages={data.pages} onPage={setPage} />}
    </div>
  );
}

function Order({ o, onDone }: { o: StaffPrint; onDone: () => void }) {
  const [mode, setMode] = useState<null | "ship" | "cancel">(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function act(body: Parameters<typeof staff.printAction>[1]) {
    setBusy(true);
    setError("");
    try {
      await staff.printAction(o.id, body);
      onDone();
    } catch (e) {
      setError(e instanceof ApiError ? Object.values((e.data as Record<string, string>) ?? {}).join(" ") || e.message : "Gagal.");
      setBusy(false);
    }
  }

  return (
    <article className="bo-panel bo-order">
      <header>
        <div>
          <span className="bo-strong">#{o.id} · {o.product_name} × {o.quantity}</span>
          <small className="muted"><Link href={`/staf/pohon/${o.tree.id}`}>{o.tree.name}</Link> · {date(o.created_at)} · {rupiah(o.amount)}</small>
        </div>
        <span className={`bo-pill ${o.status === "paid" ? "gold" : o.status === "cancelled" ? "bad" : o.status === "shipped" ? "" : "grey"}`}>{LABEL[o.status]}</span>
      </header>
      <address>
        <strong>{o.recipient_name}</strong> · {o.phone}<br />
        {o.address}, {o.city} {o.postal_code}
        <br />{[o.village, o.district, o.province].filter(Boolean).join(", ")}
        {Object.keys(o.options ?? {}).length > 0 && <><br />{Object.entries(o.options).map(([k, v]) => `${k}: ${v}`).join(" · ")}</>}
        {o.notes && <><br /><em>Catatan: {o.notes}</em></>}
      </address>
      {o.status === "shipped" && <p className="text-sm">Resi <strong className="num">{o.tracking_number}</strong> · dikirim {dateTime(o.shipped_at)}</p>}
      {mode ? (
        <div className="bo-inline">
          <input value={text} onChange={(e) => setText(e.target.value)} autoFocus
            placeholder={mode === "ship" ? "Nomor resi, mis. JNE 0123…" : "Alasan pembatalan"} aria-label={mode === "ship" ? "Nomor resi" : "Alasan"} />
          <button className={mode === "ship" ? "primary sm" : "danger sm"} disabled={busy || text.trim().length < 4}
            onClick={() => act(mode === "ship" ? { action: "ship", tracking_number: text } : { action: "cancel", reason: text })}>
            {mode === "ship" ? "Kirim & beri tahu pembeli" : "Batalkan pesanan"}
          </button>
          <button className="ghost sm" onClick={() => setMode(null)}>Batal</button>
        </div>
      ) : (
        <div className="bo-row">
          {o.status === "paid" && <button className="primary sm" disabled={busy} onClick={() => act({ action: "start_production" })}>Mulai produksi</button>}
          {(o.status === "paid" || o.status === "in_production") && <button className={o.status === "in_production" ? "primary sm" : "sm"} onClick={() => setMode("ship")}>Isi resi & kirim</button>}
          {o.status !== "shipped" && o.status !== "cancelled" && <button className="ghost sm" onClick={() => setMode("cancel")}>Batalkan</button>}
        </div>
      )}
      {error && <span className="st-err">{error}</span>}
    </article>
  );
}
