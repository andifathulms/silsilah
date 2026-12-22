"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Button from "@/components/ui/Button";
import Skeleton from "@/components/ui/states/Skeleton";
import {
  ActionDialog, Empty, ErrorNote, Filters, Head, PRINT_STATUS, Pager, StatusPill,
} from "@/components/staff/ui";
import { staff, type Paged, type StaffPrint } from "@/lib/api";
import { date, dateTime, rupiah } from "@/lib/staff-format";

type S = StaffPrint["status"];
const ORDER: S[] = ["awaiting_payment", "paid", "in_production", "shipped", "cancelled"];

/** The poster studio's choices (lib/poster.ts query keys) in the studio's own words. */
const OPTION_LABEL: Record<string, string> = {
  isi: "Isi", dari: "Dari", gen: "Generasi", ukuran: "Ukuran", arah: "Arah", judul: "Judul", sub: "Subjudul",
  tahun: "Tahun lahir–wafat", foto: "Foto", panggilan: "Nama panggilan", qr: "Kode QR",
};
const OPTION_VALUE: Record<string, Record<string, string>> = {
  isi: { semua: "Seluruh pohon", keturunan: "Keturunan dari", leluhur: "Leluhur dari" },
  ukuran: { a4: "A4 · 21 × 29,7 cm", a3: "A3 · 29,7 × 42 cm", a2: "A2 · 42 × 59,4 cm", a1: "A1 · 59,4 × 84,1 cm" },
  arah: { auto: "Otomatis", mendatar: "Mendatar", tegak: "Tegak" },
};
const FLAGS = new Set(["tahun", "foto", "panggilan", "qr"]);
function optionValue(key: string, value: string): string {
  if (FLAGS.has(key)) return value === "1" ? "Ya" : "Tidak";
  if (key === "dari") return `orang #${value}`;
  return OPTION_VALUE[key]?.[value] ?? value;
}

/** /staf/cetak: printed posters and books from paid to shipped. Shipping emails the buyer the tracking number. */
export default function PrintsPage() {
  const [st, setSt] = useState<S>("paid");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<(Paged<StaffPrint> & { counts: Record<string, number> }) | null>(null);
  const [error, setError] = useState<unknown>(null);

  const load = useCallback(() => {
    setError(null);
    staff.prints({ status: st, page }).then(setData).catch(setError);
  }, [st, page]);
  useEffect(load, [load]);

  const c = data?.counts ?? {};
  return (
    <>
      <Head title="Pesanan cetak" subtitle="Dari bayar sampai terkirim" />
      <Filters label="Status" value={st} onChange={(s) => { setSt(s); setPage(1); }}
        items={ORDER.map((k) => [k, PRINT_STATUS[k][0], c[k]])} />
      {error ? (
        <ErrorNote error={error} onRetry={load} />
      ) : !data ? (
        <Skeleton height={320} radius="md" />
      ) : data.results.length === 0 ? (
        <Empty>Tidak ada pesanan dengan status ini.</Empty>
      ) : (
        <div className="bo-cards">
          {data.results.map((o) => <Order key={o.id} o={o} onDone={load} />)}
        </div>
      )}
      {data && <Pager page={data.page} pages={data.pages} onPage={setPage} />}
    </>
  );
}

function Order({ o, onDone }: { o: StaffPrint; onDone: () => void }) {
  const [mode, setMode] = useState<null | "ship" | "cancel">(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);

  async function start() {
    setBusy(true);
    setError(null);
    try {
      await staff.printAction(o.id, { action: "start_production" });
      onDone();
    } catch (e) {
      setError(e);
      setBusy(false);
    }
  }

  const place = [o.village, o.district].filter(Boolean).join(", ");
  const city = [[o.city, o.province].filter(Boolean).join(", "), o.postal_code].filter(Boolean).join(" ");
  const options = Object.entries(o.options ?? {});
  const titleId = `order-${o.id}`;
  return (
    <article className="card bo-panel" aria-labelledby={titleId}>
      <div className="bo-row">
        <h2 id={titleId}>#{o.id} · {o.product_name} × {o.quantity}</h2>
        <StatusPill map={PRINT_STATUS} status={o.status} />
      </div>
      <p className="bo-small">
        <Link href={`/staf/pohon/${o.tree.id}`} className="bo-a">{o.tree.name}</Link> · {date(o.created_at)} · {rupiah(o.amount)}
      </p>
      <address className="bo-address">
        <span className="bo-strong">{o.recipient_name}</span>{o.phone && ` · ${o.phone}`}
        {o.address && <><br />{o.address}</>}
        {place && <><br />{place}</>}
        {city && <><br />{city}</>}
        {o.notes && <><br />Catatan: {o.notes}</>}
      </address>
      {options.length > 0 && (
        <dl className="bo-facts">
          {options.map(([k, v]) => (
            <div key={k}><dt>{OPTION_LABEL[k] ?? k}</dt><dd>{optionValue(k, v)}</dd></div>
          ))}
        </dl>
      )}
      {o.status === "shipped" && (
        <p>Resi <span className="bo-strong">{o.tracking_number}</span> · dikirim {dateTime(o.shipped_at)}</p>
      )}
      {(o.status === "paid" || o.status === "in_production" || o.status === "awaiting_payment") && (
        <div className="bo-row">
          {o.status === "paid" && <Button size={40} loading={busy} onClick={start}>Mulai produksi</Button>}
          {(o.status === "paid" || o.status === "in_production") && (
            <Button size={40} onClick={() => setMode("ship")}>Isi resi & kirim</Button>
          )}
          <Button size={40} onClick={() => setMode("cancel")}>Batalkan</Button>
        </div>
      )}
      <ErrorNote error={error} />
      <ActionDialog
        open={mode === "ship"}
        onClose={() => setMode(null)}
        title={`Kirim pesanan #${o.id}`}
        note="Pembeli menerima email berisi nomor resi."
        label="Nomor resi"
        placeholder="mis. JNE 0123…"
        min={4}
        why="Tulis nomor resinya, minimal 4 huruf."
        action="Kirim & beri tahu pembeli"
        onSubmit={async (tracking_number) => {
          await staff.printAction(o.id, { action: "ship", tracking_number });
          setMode(null);
          onDone();
        }}
      />
      <ActionDialog
        open={mode === "cancel"}
        onClose={() => setMode(null)}
        title={`Batalkan pesanan #${o.id}?`}
        label="Alasan"
        min={4}
        why="Tulis alasannya, minimal 4 huruf."
        action="Batalkan pesanan"
        danger
        onSubmit={async (reason) => {
          await staff.printAction(o.id, { action: "cancel", reason });
          setMode(null);
          onDone();
        }}
      />
    </article>
  );
}
