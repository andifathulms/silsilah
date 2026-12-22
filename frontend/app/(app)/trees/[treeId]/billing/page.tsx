"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Check, Copy, Crown, Infinity as InfinityIcon, MessageCircle, Sparkles, Users, X } from "lucide-react";
import { api } from "@/lib/api";
import { isAuthenticated } from "@/lib/auth";
import { num } from "@/lib/format";
import { humanizeError } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";
import { formatBytes, formatIDR } from "@/lib/money";
import { formatDate } from "@/lib/people";
import type { Catalog, Patungan, Product, Tree, TreeBilling } from "@/lib/types";
import TopBar from "@/components/TopBar";
import TreeState from "@/components/ui/states/TreeState";
import Modal from "@/components/Modal";
import { useFeedback } from "@/components/ui/Feedback";

type Cycle = "year" | "month";

export default function BillingPage() {
  const params = useParams();
  const router = useRouter();
  const { t, locale } = useI18n();
  const { toast, confirm } = useFeedback();
  const treeId = Number(params.treeId);

  const [tree, setTree] = useState<Tree | null>(null);
  const [billing, setBilling] = useState<TreeBilling | null>(null);
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [cycle, setCycle] = useState<Cycle>("year");
  const [pagSize, setPagSize] = useState("paguyuban_500_year");
  const [busy, setBusy] = useState<string | null>(null);
  const [splitFor, setSplitFor] = useState<Product | null>(null);
  const [error, setError] = useState<unknown>(null);

  const load = useCallback(async () => {
    try {
      const [tr, b, c] = await Promise.all([api.getTree(treeId), api.treeBilling(treeId), api.catalog()]);
      setTree(tr);
      setBilling(b);
      setCatalog(c);
    } catch (err) {
      setError(err);
    }
  }, [treeId]);

  useEffect(() => {
    if (!isAuthenticated()) {
      router.replace("/login");
      return;
    }
    load();
  }, [load, router]);

  const product = (code: string) => catalog?.products.find((p) => p.code === code);

  // "Patungan keluarga" from the upgrade sheet lands here with ?split=1:
  // open the split dialog for Keluarga straight away (owner only).
  useEffect(() => {
    if (!catalog || !billing?.is_owner) return;
    if (new URLSearchParams(window.location.search).get("split") !== "1") return;
    const keluarga = catalog.products.find((p) => p.code === "keluarga_year");
    if (keluarga) setSplitFor(keluarga);
    window.history.replaceState(null, "", window.location.pathname);
  }, [catalog, billing]);

  async function pay(code: string) {
    setBusy(code);
    try {
      const { redirect_url } = await api.checkout(treeId, code);
      window.location.href = redirect_url;
    } catch (err) {
      toast({ tone: "error", message: humanizeError(err, t) });
      setBusy(null);
    }
  }

  async function cancelPatungan(p: Patungan) {
    const ok = await confirm({ title: t("billing.cancel"), confirmLabel: t("billing.cancel"), danger: true });
    if (!ok) return;
    await api.cancelPatungan(p.token);
    await load();
  }

  if (error)
    return (
      <>
        <TopBar />
        <main className="page-narrow">
          <TreeState
            error={error}
            onRetry={() => {
              setError(null);
              load();
            }}
          />
        </main>
      </>
    );

  const context = (
    <nav className="ws-crumbs" aria-label="Breadcrumb">
      <Link href="/trees" className="ws-crumb hide-sm">{t("tree.crumbMyTrees")}</Link>
      <span className="ws-sep hide-sm" aria-hidden>/</span>
      <Link href={`/trees/${treeId}`} className="ws-crumb truncate">{tree?.name ?? "…"}</Link>
      <span className="ws-sep" aria-hidden>/</span>
      <span className="ws-title truncate">{t("billing.title")}</span>
    </nav>
  );

  if (!billing || !catalog)
    return (
      <>
        <TopBar context={context} back={{ label: tree?.name ?? t("workspace.backToTree"), href: `/trees/${treeId}` }} />
        <div className="container billing" aria-busy="true">
          <div className="card skeleton-card" />
        </div>
      </>
    );

  const ent = billing.entitlements;
  const usage = billing.usage;
  const current = billing.plan;
  const isOwner = billing.is_owner;
  const keluarga = product(cycle === "year" ? "keluarga_year" : "keluarga_month");
  const warisan = product("warisan");
  const pag = product(pagSize);
  const lifetime = current.code === "warisan";

  return (
    <>
      <TopBar context={context} back={{ label: tree?.name ?? t("workspace.backToTree"), href: `/trees/${treeId}` }} />
      <div className="container billing">
        {/* Current plan + usage */}
        <section className="card billing-current">
          <div className="billing-current-head">
            <div>
              <span className="label">{t("billing.currentPlan")}</span>
              <h1 className="billing-plan-name">{current.name}</h1>
              <p className="muted mb-0">
                {current.code === "gratis"
                  ? t("billing.freeForever")
                  : billing.plan_expires_at
                  ? t("billing.activeUntil", { date: formatDate(billing.plan_expires_at.slice(0, 10), locale) })
                  : t("billing.lifetime")}
              </p>
            </div>
            <span className={`plan-badge ${current.family}`}>
              {current.family === "paguyuban" ? <Users size={14} /> : current.family === "keluarga" ? <Crown size={14} /> : <Sparkles size={14} />}
              {current.name}
            </span>
          </div>
          <div className="meters">
            <Meter label={t("billing.people")} used={usage.people} max={ent.max_people} unlimited={t("billing.unlimited")} />
            <Meter label={t("billing.editors")} used={usage.editors} max={ent.max_editors} unlimited={t("billing.unlimited")} />
            <Meter
              label={t("billing.storage")}
              used={usage.storage_bytes}
              max={ent.storage_mb * 1024 * 1024}
              unlimited={t("billing.unlimited")}
              format={formatBytes}
            />
          </div>
          {!isOwner && <p className="legacy-note mb-0">{t("billing.ownerOnly")}</p>}
        </section>

        {/* Open patungan */}
        {isOwner && (billing.patungan?.length ?? 0) > 0 && (
          <section className="card">
            <h2 className="card-title">{t("billing.patunganOpen")}</h2>
            <p className="muted text-sm">{t("billing.patunganSub")}</p>
            <div className="patungan-list">
              {billing.patungan!.map((p) => (
                <PatunganRow key={p.token} p={p} treeName={tree?.name ?? ""} onCancel={() => cancelPatungan(p)} />
              ))}
            </div>
          </section>
        )}

        {/* Plan picker */}
        {isOwner && (
          <section className="billing-plans">
            <div className="row spread wrap">
              <div>
                <h2 className="mb-0">{t("billing.choose")}</h2>
                <p className="muted mb-0">{t("billing.chooseSub")}</p>
              </div>
              <div className="segmented cycle" role="radiogroup" aria-label={t("billing.yearly")}>
                <button type="button" role="radio" aria-checked={cycle === "year"} className={cycle === "year" ? "active" : ""} onClick={() => setCycle("year")}>
                  {t("billing.yearly")} <span className="save-chip">{t("billing.saveYearly")}</span>
                </button>
                <button type="button" role="radio" aria-checked={cycle === "month"} className={cycle === "month" ? "active" : ""} onClick={() => setCycle("month")}>
                  {t("billing.monthly")}
                </button>
              </div>
            </div>

            <div className="plan-grid">
              {keluarga && (
                <PlanCard
                  name="Keluarga"
                  icon={<Crown size={18} />}
                  price={keluarga.price}
                  per={cycle === "year" ? t("billing.perYear") : t("billing.perMonth")}
                  features={[t("billing.k1"), t("billing.k2"), t("billing.k3"), t("billing.k4")]}
                  featured
                  isCurrent={current.code === "keluarga"}
                  disabled={lifetime}
                  busy={busy === keluarga.code}
                  onPay={() => pay(keluarga.code)}
                  onSplit={() => setSplitFor(keluarga)}
                />
              )}
              {warisan && (
                <PlanCard
                  name="Warisan"
                  icon={<InfinityIcon size={18} />}
                  price={warisan.price}
                  per={t("billing.once")}
                  note={catalog.warisan_left > 0 ? t("billing.left", { n: num(catalog.warisan_left), cap: num(catalog.warisan_cap) }) : t("billing.soldOut")}
                  features={[t("billing.w1"), t("billing.w2"), t("billing.w3")]}
                  isCurrent={lifetime}
                  disabled={lifetime || catalog.warisan_left <= 0}
                  busy={busy === warisan.code}
                  onPay={() => pay(warisan.code)}
                  onSplit={() => setSplitFor(warisan)}
                />
              )}
              {pag && (
                <PlanCard
                  name="Paguyuban"
                  icon={<Users size={18} />}
                  price={pag.price}
                  per={t("billing.perYear")}
                  features={[t("billing.p1"), t("billing.p2"), t("billing.p4")]}
                  isCurrent={current.family === "paguyuban" && current.code === pag.plan}
                  busy={busy === pag.code}
                  onPay={() => pay(pag.code)}
                  onSplit={() => setSplitFor(pag)}
                  extra={
                    <label className="pag-size">
                      <span>{t("billing.size")}</span>
                      <select value={pagSize} onChange={(e) => setPagSize(e.target.value)}>
                        <option value="paguyuban_500_year">{t("billing.upTo", { n: 500 })}</option>
                        <option value="paguyuban_2000_year">{t("billing.upTo", { n: "2.000" })}</option>
                        <option value="paguyuban_plus_year">{t("billing.unlimitedPeople")}</option>
                      </select>
                    </label>
                  }
                />
              )}
            </div>
            <p className="muted text-sm always-free"><Check size={15} /> {t("billing.alwaysFree")}</p>
          </section>
        )}

        {/* History */}
        {isOwner && (
          <section className="card">
            <h2 className="card-title">{t("billing.history")}</h2>
            {(billing.payments?.length ?? 0) === 0 ? (
              <p className="muted mb-0">{t("billing.noHistory")}</p>
            ) : (
              <div className="table-wrap">
                <table className="history">
                  <tbody>
                    {billing.payments!.map((p) => (
                      <tr key={p.order_id}>
                        <td>
                          <div>{p.description}</div>
                          <div className="muted text-xs num">{p.order_id} · {formatDate(p.created_at.slice(0, 10), locale)}</div>
                        </td>
                        <td className="num nowrap">{formatIDR(p.amount)}</td>
                        <td>
                          {p.status === "pending" ? (
                            <Link href={`/checkout/${p.order_id}`} className={`status-pill ${p.status}`}>{t(`billing.status.${p.status}`)}</Link>
                          ) : (
                            <span className={`status-pill ${p.status}`}>{t(`billing.status.${p.status}`)}</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </div>

      {splitFor && (
        <Modal title={t("billing.splitTitle", { plan: splitFor.name })} subtitle={t("billing.patunganSub")} onClose={() => setSplitFor(null)}>
          <SplitForm
            product={splitFor}
            onCancel={() => setSplitFor(null)}
            onCreate={async (message) => {
              await api.createPatungan(treeId, splitFor.code, message);
              setSplitFor(null);
              await load();
            }}
          />
        </Modal>
      )}
    </>
  );
}

function Meter({
  label,
  used,
  max,
  unlimited,
  format = (n) => num(n),
}: {
  label: string;
  used: number;
  max: number | null;
  unlimited: string;
  format?: (n: number) => string;
}) {
  const pct = max ? Math.min(100, (used / max) * 100) : 0;
  const tone = max && pct >= 100 ? "full" : max && pct >= 90 ? "near" : "";
  return (
    <div className={`meter ${tone}`}>
      <div className="meter-head">
        <span>{label}</span>
        <span className="num">
          {format(used)} <span className="muted">/ {max ? format(max) : unlimited}</span>
        </span>
      </div>
      <div
        className="meter-bar"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={max ?? undefined}
        aria-valuenow={used}
      >
        <i style={{ width: max ? `${pct}%` : "6%" }} />
      </div>
    </div>
  );
}

function PlanCard({
  name,
  icon,
  price,
  per,
  note,
  features,
  featured,
  isCurrent,
  disabled,
  busy,
  onPay,
  onSplit,
  extra,
}: {
  name: string;
  icon: React.ReactNode;
  price: number;
  per: string;
  note?: string;
  features: string[];
  featured?: boolean;
  isCurrent?: boolean;
  disabled?: boolean;
  busy?: boolean;
  onPay: () => void;
  onSplit: () => void;
  extra?: React.ReactNode;
}) {
  const { t } = useI18n();
  return (
    <div className={`plan-card ${featured ? "featured" : ""} ${isCurrent ? "current" : ""}`}>
      <div className="plan-card-name">
        <span className="plan-icon">{icon}</span>
        {name}
        {isCurrent && <span className="badge forest">{t("billing.current")}</span>}
      </div>
      <div className="plan-price num">
        {formatIDR(price)} <small>{per}</small>
      </div>
      {note && <div className="plan-note">{note}</div>}
      {extra}
      <ul className="plan-features">
        {features.map((f) => (
          <li key={f}><Check size={15} /> {f}</li>
        ))}
      </ul>
      <div className="plan-actions">
        <button className={featured ? "primary" : ""} onClick={onPay} disabled={disabled || busy}>
          {busy ? "…" : t("billing.payNow")}
        </button>
        <button className="ghost" onClick={onSplit} disabled={disabled}>
          <Users size={15} /> {t("billing.split")}
        </button>
      </div>
    </div>
  );
}

function PatunganRow({ p, treeName, onCancel }: { p: Patungan; treeName: string; onCancel: () => void }) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  const url = typeof window !== "undefined" ? `${window.location.origin}/pay/${p.token}` : `/pay/${p.token}`;
  const pct = Math.min(100, (p.raised / p.target_amount) * 100);
  const wa = `https://wa.me/?text=${encodeURIComponent(t("billing.waText", { tree: treeName, url }))}`;
  return (
    <div className="patungan-row">
      <div className="row spread wrap gap-sm">
        <strong>{p.product_name}</strong>
        <span className="num text-sm">
          {formatIDR(p.raised)} <span className="muted">/ {formatIDR(p.target_amount)}</span>
        </span>
      </div>
      <div className="meter-bar"><i style={{ width: `${pct}%` }} /></div>
      <div className="row wrap gap-sm">
        <button
          className="sm"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(url);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            } catch {
              window.prompt(t("billing.copyLink"), url);
            }
          }}
        >
          {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? t("members.copied") : t("billing.copyLink")}
        </button>
        <a className="btn sm" href={wa} target="_blank" rel="noreferrer">
          <MessageCircle size={14} /> {t("billing.shareWa")}
        </a>
        <button className="sm ghost danger-text" onClick={onCancel}>
          <X size={14} /> {t("billing.cancel")}
        </button>
      </div>
    </div>
  );
}

function SplitForm({
  product,
  onCreate,
  onCancel,
}: {
  product: Product;
  onCreate: (message: string) => Promise<void>;
  onCancel: () => void;
}) {
  const { t } = useI18n();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
          await onCreate(message);
        } finally {
          setBusy(false);
        }
      }}
    >
      <p className="split-amount num">{formatIDR(product.price)}</p>
      <label htmlFor="split-msg">{t("billing.splitMsg")}</label>
      <textarea id="split-msg" rows={3} value={message} placeholder={t("billing.splitMsgPh")} onChange={(e) => setMessage(e.target.value)} maxLength={300} />
      <div className="form-actions">
        <button type="button" onClick={onCancel}>{t("common.cancel")}</button>
        <button className="primary" type="submit" disabled={busy}>
          <Users size={15} /> {t("billing.splitCreate")}
        </button>
      </div>
    </form>
  );
}
