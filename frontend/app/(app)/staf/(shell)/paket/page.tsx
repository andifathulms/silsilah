"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { Clock } from "lucide-react";
import Button from "@/components/ui/Button";
import { useFeedback } from "@/components/ui/Feedback";
import Field, { Input, Select } from "@/components/ui/Field";
import Skeleton from "@/components/ui/states/Skeleton";
import { ErrorNote, Head, KpiTile, Panel, PlanPill, staffError } from "@/components/staff/ui";
import { staff, type StaffPlans, type StaffTreeRow } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { ago, date, n } from "@/lib/staff-format";

/** /staf/paket: paid trees, what ends soon (with a reminder email), what lapsed, and giving a plan (superadmin). */
export default function PlansPage() {
  const [data, setData] = useState<StaffPlans | null>(null);
  const [error, setError] = useState<unknown>(null);
  const load = useCallback(() => {
    setError(null);
    staff.plans().then(setData).catch(setError);
  }, []);
  useEffect(load, [load]);

  if (!data)
    return (
      <>
        <Head title="Paket & langganan" subtitle="Yang berjalan, yang hampir habis, dan hadiah paket" />
        {error ? <ErrorNote error={error} onRetry={load} /> : <Skeleton height={320} radius="md" />}
      </>
    );
  return (
    <>
      <Head title="Paket & langganan" subtitle="Yang berjalan, yang hampir habis, dan hadiah paket" />
      <dl className="bo-kpis">
        <KpiTile label="Pohon berbayar" value={n(data.paid_trees)} note="paket aktif sekarang" />
        <KpiTile label="Berakhir 30 hari" value={n(data.ending_30)} note="perlu diingatkan" />
        <KpiTile label="Berakhir 30 hari lalu" value={n(data.lapsed_30)} note="kembali ke Gratis" />
        <KpiTile label="Kuota Warisan" value={`${n(data.warisan.sold)} / ${n(data.warisan.cap)}`} note="penawaran seumur hidup" />
      </dl>

      <div className="bo-grid2">
        <Panel title="Berakhir dalam 30 hari">
          {data.ending.length === 0 ? (
            <p className="bo-small">Tidak ada.</p>
          ) : (
            <ul className="bo-todo is-one">
              {data.ending.map((t) => <Ending key={t.id} t={t} />)}
            </ul>
          )}
        </Panel>
        <Panel title="Beri paket">
          {data.can_grant ? <Grant products={data.products} onDone={load} /> : (
            <p className="bo-small">Hanya superadmin yang bisa memberi paket.</p>
          )}
        </Panel>
      </div>

      <div className="bo-grid2">
        <Panel title="Baru saja berakhir">
          {data.lapsed.length === 0 ? <p className="bo-small">Tidak ada.</p> : (
            <ul className="bo-list">
              {data.lapsed.map((t) => (
                <li key={t.id}>
                  <Link href={`/staf/pohon/${t.id}`} className="bo-a is-strong">{t.name}</Link>
                  <span className="bo-small">{t.owner.username} · berakhir {date(t.expired_at)}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="Hadiah yang pernah diberikan">
          {data.gifts.length === 0 ? <p className="bo-small">Belum ada.</p> : (
            <ul className="bo-list">
              {data.gifts.map((g, i) => (
                <li key={i}>
                  <Link href={`/staf/pohon/${g.tree.id}`} className="bo-a is-strong">{g.tree.name}</Link>
                  <span className="bo-small">{g.description} · {g.by} · {date(g.at)}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <Panel title="Semua paket">
        <dl className="bo-facts">
          {data.plans.map((p) => <div key={p.code}><dt><PlanPill name={p.name} /></dt><dd>{n(p.trees)} pohon</dd></div>)}
        </dl>
      </Panel>
    </>
  );
}

function Ending({ t }: { t: StaffPlans["ending"][number] }) {
  const { t: tr } = useI18n();
  const { toast } = useFeedback();
  const [reminded, setReminded] = useState(t.reminded_at);
  const [busy, setBusy] = useState(false);
  async function remind() {
    setBusy(true);
    try {
      setReminded((await staff.remind(t.id)).reminded_at);
      toast({ tone: "success", message: "Pengingat terkirim" });
    } catch (e) {
      toast({ tone: "error", message: staffError(e, tr) });
    } finally {
      setBusy(false);
    }
  }
  return (
    <li>
      <Clock size={20} aria-hidden />
      <div>
        <p><Link href={`/staf/pohon/${t.id}`} className="bo-a is-strong">{t.name}</Link> · {t.plan_name}</p>
        <p className="bo-small">
          berakhir {date(t.plan_expires_at)} ({ago(t.plan_expires_at)}) · {t.owner_email || "pemilik tanpa email"}
          {reminded && ` · diingatkan ${ago(reminded)}`}
        </p>
      </div>
      <Button size={40} loading={busy} disabled={!t.owner_email} reason={t.owner_email ? undefined : "Pemilik tanpa email"} onClick={remind}>
        {reminded ? "Ingatkan lagi" : "Kirim pengingat"}
      </Button>
    </li>
  );
}

/** Give a plan without payment: pick a tree from the search list, a plan and a reason. */
function Grant({ products, onDone }: { products: StaffPlans["products"]; onDone: () => void }) {
  const { t } = useI18n();
  const { toast } = useFeedback();
  const listId = useId();
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<StaffTreeRow[]>([]);
  const [active, setActive] = useState(0);
  const [tree, setTree] = useState<StaffTreeRow | null>(null);
  const [product, setProduct] = useState(products[0]?.code ?? "");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!q.trim() || tree) {
      setHits([]);
      return;
    }
    const id = setTimeout(() => staff.trees({ q }).then((d) => { setHits(d.results.slice(0, 6)); setActive(0); }).catch(() => {}), 250);
    return () => clearTimeout(id);
  }, [q, tree]);

  function choose(h: StaffTreeRow) {
    setTree(h);
    setHits([]);
  }
  function onKey(e: React.KeyboardEvent) {
    if (!hits.length) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => (a + 1) % hits.length); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => (a - 1 + hits.length) % hits.length); }
    else if (e.key === "Enter") { e.preventDefault(); choose(hits[active]); }
    else if (e.key === "Escape") setHits([]);
  }

  const short = reason.trim().length < 5;
  async function give() {
    if (!tree || short) return;
    setBusy(true);
    setError("");
    try {
      const r = await staff.grant(tree.id, product, reason.trim());
      toast({ tone: "success", message: `${r.name} sekarang ${r.plan_name}${r.plan_expires_at ? ` sampai ${date(r.plan_expires_at)}` : ""}.` });
      setTree(null);
      setQ("");
      setReason("");
      onDone();
    } catch (e) {
      setError(staffError(e, t));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="bo-form">
      <p className="bo-small">Untuk mitra, penguji, atau menebus masalah. Tercatat sebagai pembayaran Rp 0 dan di log.</p>
      {tree ? (
        <div className="field">
          <p className="bo-label">Pohon</p>
          <div className="bo-row">
            <span className="bo-strong">{tree.name}</span>
            <span className="bo-small">{tree.owner.username}</span>
            <Button variant="text" size={40} onClick={() => { setTree(null); requestAnimationFrame(() => input.current?.focus()); }}>Ganti</Button>
          </div>
        </div>
      ) : (
        <Field label="Pohon">
          <Input
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={onKey}
            placeholder="Cari nama pohon atau pemilik"
            autoComplete="off"
            role="combobox"
            aria-expanded={hits.length > 0}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={hits.length ? `${listId}-${active}` : undefined}
          />
        </Field>
      )}
      {!tree && hits.length > 0 && (
        <ul className="bo-pick" role="listbox" id={listId} aria-label="Pohon yang cocok">
          {hits.map((h, i) => (
            <li
              key={h.id}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(h)}
            >
              <span className="bo-strong">{h.name}</span>
              <span className="bo-small">{h.owner.username} · {h.plan_name}</span>
            </li>
          ))}
        </ul>
      )}
      <Field label="Paket">
        <Select value={product} onChange={(e) => setProduct(e.target.value)}>
          {products.map((p) => <option key={p.code} value={p.code}>{p.name}</option>)}
        </Select>
      </Field>
      <Field label="Alasan" error={error || undefined}>
        <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="mis. penguji beta, mitra paguyuban" />
      </Field>
      <span>
        <Button variant="filled" loading={busy} disabled={!tree || short}
          reason={!tree ? "Pilih pohonnya dulu." : short ? "Tulis alasannya, minimal 5 huruf." : undefined} onClick={give}>
          Beri paket
        </Button>
      </span>
    </div>
  );
}
