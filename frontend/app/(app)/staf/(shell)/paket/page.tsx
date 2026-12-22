"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ApiError, staff, type StaffPlans, type StaffTreeRow } from "@/lib/api";
import { ErrorNote, Head, PlanPill } from "@/components/staff/ui";
import { ago, date, n } from "@/lib/staff-format";

/** /staf/paket: paid trees, what ends soon (with a reminder email), what
 * lapsed, and giving a plan (superadmin). */
export default function PlansPage() {
  const [data, setData] = useState<StaffPlans | null>(null);
  const [error, setError] = useState("");
  const load = useCallback(() => {
    staff.plans().then(setData).catch((e) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  if (!data) return <div className="st-page"><ErrorNote error={error} />{!error && <p className="muted">Memuat…</p>}</div>;
  return (
    <div className="st-page">
      <Head title="Paket & langganan" subtitle="Yang berjalan, yang hampir habis, dan hadiah paket" />
      <ErrorNote error={error} />
      <dl className="bo-kpis">
        <div className="bo-kpi"><dt>Pohon berbayar</dt><dd className="num">{n(data.paid_trees)}</dd><span className="bo-delta">paket aktif sekarang</span></div>
        <div className="bo-kpi"><dt>Berakhir 30 hari</dt><dd className="num">{n(data.ending_30)}</dd><span className="bo-delta">perlu diingatkan</span></div>
        <div className="bo-kpi"><dt>Berakhir 30 hari lalu</dt><dd className="num">{n(data.lapsed_30)}</dd><span className="bo-delta">kembali ke Gratis</span></div>
        <div className="bo-kpi"><dt>Kuota Warisan</dt><dd className="num">{n(data.warisan.sold)} / {n(data.warisan.cap)}</dd><span className="bo-delta">penawaran seumur hidup</span></div>
      </dl>

      <div className="bo-grid2">
        <section className="bo-panel">
          <h2>Berakhir dalam 30 hari</h2>
          {data.ending.length === 0 ? <p className="muted text-sm">Tidak ada.</p> : (
            <ul className="bo-todo">
              {data.ending.map((t) => <Ending key={t.id} t={t} />)}
            </ul>
          )}
        </section>
        <section className="bo-panel">
          <h2>Beri paket</h2>
          {data.can_grant ? <Grant products={data.products} onDone={load} /> : (
            <p className="muted text-sm">Hanya superadmin yang bisa memberi paket.</p>
          )}
        </section>
      </div>

      <div className="bo-grid2">
        <section className="bo-panel">
          <h2>Baru saja berakhir</h2>
          {data.lapsed.length === 0 ? <p className="muted text-sm">Tidak ada.</p> : (
            <ul className="bo-list">
              {data.lapsed.map((t) => (
                <li key={t.id}><Link href={`/staf/pohon/${t.id}`} className="bo-strong">{t.name}</Link>
                  <span className="muted">{t.owner.username} · berakhir {date(t.expired_at)}</span></li>
              ))}
            </ul>
          )}
        </section>
        <section className="bo-panel">
          <h2>Hadiah yang pernah diberikan</h2>
          {data.gifts.length === 0 ? <p className="muted text-sm">Belum ada.</p> : (
            <ul className="bo-list">
              {data.gifts.map((g, i) => (
                <li key={i}><Link href={`/staf/pohon/${g.tree.id}`} className="bo-strong">{g.tree.name}</Link>
                  <span className="muted">{g.description} · {g.by} · {date(g.at)}</span></li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="bo-panel">
        <h2>Semua paket</h2>
        <dl className="bo-facts">
          {data.plans.map((p) => <div key={p.code}><dt><PlanPill code={p.code} name={p.name} /></dt><dd className="num">{n(p.trees)} pohon</dd></div>)}
        </dl>
      </section>
    </div>
  );
}

function Ending({ t }: { t: StaffPlans["ending"][number] }) {
  const [reminded, setReminded] = useState(t.reminded_at);
  const [state, setState] = useState("");
  async function remind() {
    setState("Mengirim…");
    try {
      setReminded((await staff.remind(t.id)).reminded_at);
      setState("");
    } catch (e) {
      setState(e instanceof ApiError ? e.message : "Gagal.");
    }
  }
  return (
    <li>
      <span className="bo-sev warn" aria-hidden="true" />
      <span>
        <Link href={`/staf/pohon/${t.id}`} className="bo-strong">{t.name}</Link> · {t.plan_name}
        <small>berakhir {date(t.plan_expires_at)} ({ago(t.plan_expires_at)}) · {t.owner_email || "pemilik tanpa email"}
          {reminded && ` · diingatkan ${ago(reminded)}`}{state && ` · ${state}`}</small>
      </span>
      <button className="sm" onClick={remind} disabled={!t.owner_email}>{reminded ? "Ingatkan lagi" : "Kirim pengingat"}</button>
    </li>
  );
}

function Grant({ products, onDone }: { products: StaffPlans["products"]; onDone: () => void }) {
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<StaffTreeRow[]>([]);
  const [tree, setTree] = useState<StaffTreeRow | null>(null);
  const [product, setProduct] = useState(products[0]?.code ?? "");
  const [reason, setReason] = useState("");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    if (!q.trim() || tree) return setHits([]);
    const t = setTimeout(() => staff.trees({ q }).then((d) => setHits(d.results.slice(0, 6))).catch(() => {}), 250);
    return () => clearTimeout(t);
  }, [q, tree]);

  async function give() {
    if (!tree) return;
    setMsg("");
    try {
      const r = await staff.grant(tree.id, product, reason);
      setMsg(`${r.name} sekarang ${r.plan_name}${r.plan_expires_at ? ` sampai ${date(r.plan_expires_at)}` : ""}.`);
      setTree(null);
      setQ("");
      setReason("");
      onDone();
    } catch (e) {
      setMsg(e instanceof ApiError ? Object.values((e.data as Record<string, string>) ?? {}).join(" ") || e.message : "Gagal.");
    }
  }

  return (
    <div className="bo-form">
      <p className="muted text-sm">Untuk mitra, penguji, atau menebus masalah. Tercatat sebagai pembayaran Rp 0 dan di log.</p>
      <label htmlFor="g-tree">Pohon</label>
      {tree ? (
        <div className="bo-row"><span className="bo-strong">{tree.name}</span><span className="muted">{tree.owner.username}</span>
          <button className="ghost sm" onClick={() => setTree(null)}>Ganti</button></div>
      ) : (
        <div className="bo-pick">
          <input id="g-tree" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari nama pohon atau pemilik" autoComplete="off" />
          {hits.length > 0 && (
            <ul>{hits.map((h) => <li key={h.id}><button type="button" onClick={() => setTree(h)}>{h.name} <span className="muted">· {h.owner.username} · {h.plan_name}</span></button></li>)}</ul>
          )}
        </div>
      )}
      <label htmlFor="g-product">Paket</label>
      <select id="g-product" value={product} onChange={(e) => setProduct(e.target.value)}>
        {products.map((p) => <option key={p.code} value={p.code}>{p.name}</option>)}
      </select>
      <label htmlFor="g-reason">Alasan</label>
      <input id="g-reason" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="mis. penguji beta, mitra paguyuban" />
      <button className="primary" disabled={!tree || reason.trim().length < 5} onClick={give}>Beri paket</button>
      {msg && <p className="text-sm" aria-live="polite">{msg}</p>}
    </div>
  );
}
