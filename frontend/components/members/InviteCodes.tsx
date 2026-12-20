"use client";

import { useEffect, useId, useState } from "react";
import QRCode from "qrcode";
import { Check, Copy, Maximize2, MessageCircle, Plus, X } from "lucide-react";
import { api, isPlanLimit } from "@/lib/api";
import { humanizeError } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";
import { formatDate } from "@/lib/people";
import type { Invitation, Person, Tree } from "@/lib/types";
import Modal from "@/components/Modal";
import { openUpgradeSheet } from "@/components/billing/UpgradeSheet";
import { useFeedback } from "@/components/ui/Feedback";

type Role = "viewer" | "editor";

// Mirrors the server's CODE_DEFAULTS, so the form opens on the safe choice.
const DEFAULTS: Record<Role, { uses: string; days: string; approval: boolean }> = {
  viewer: { uses: "", days: "30", approval: false },
  editor: { uses: "1", days: "7", approval: true },
};

function joinUrl(code: string) {
  if (typeof window === "undefined") return `/join/${code}`;
  return `${window.location.origin}/join/${code}`;
}

/**
 * Kode undangan: the admin creates a short code with a role, shares it on
 * WhatsApp or shows it big at a reunion, and can see uses and revoke it.
 */
export default function InviteCodes({
  treeId,
  tree,
  people,
}: {
  treeId: number;
  tree: Tree;
  people: Person[];
}) {
  const { t, locale } = useI18n();
  const { toast, confirm } = useFeedback();
  const uid = useId();
  const editorsLocked = tree.entitlements?.max_editors === 0;
  const [codes, setCodes] = useState<Invitation[] | null>(null);
  const [creating, setCreating] = useState(false);
  const [role, setRole] = useState<Role>("viewer");
  const [uses, setUses] = useState(DEFAULTS.viewer.uses);
  const [days, setDays] = useState(DEFAULTS.viewer.days);
  const [approval, setApproval] = useState(DEFAULTS.viewer.approval);
  const [person, setPerson] = useState<number | "">("");
  const [label, setLabel] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState<number | null>(null);
  const [big, setBig] = useState<Invitation | null>(null);
  const [showOld, setShowOld] = useState(false);

  const load = () => api.listInvitations(treeId).then(setCodes).catch(() => setCodes([]));
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [treeId]);

  function pickRole(r: Role) {
    setRole(r);
    setUses(DEFAULTS[r].uses);
    setDays(DEFAULTS[r].days);
    setApproval(DEFAULTS[r].approval);
  }

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const inv = await api.createInvitation(treeId, {
        role,
        max_uses: uses ? Number(uses) : null,
        expires_in_days: days ? Number(days) : null,
        needs_approval: approval,
        person: person === "" ? null : person,
        label: label.trim(),
      });
      setCreating(false);
      setPerson("");
      setLabel("");
      await load();
      setBig(inv);
    } catch (err) {
      if (!isPlanLimit(err)) toast({ tone: "error", message: humanizeError(err, t) });
    } finally {
      setBusy(false);
    }
  }

  function message(inv: Invitation) {
    return t("codes.waText", {
      tree: tree.name,
      role: t(inv.role === "editor" ? "codes.roleEditor" : "codes.roleViewer"),
      code: inv.display_code,
      link: joinUrl(inv.code),
    });
  }

  async function copy(inv: Invitation) {
    try {
      await navigator.clipboard.writeText(message(inv));
      setCopied(inv.id);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      setBig(inv);
    }
  }

  async function revoke(inv: Invitation) {
    const ok = await confirm({
      title: t("codes.revokeTitle", { code: inv.display_code }),
      body: t("codes.revokeBody"),
      confirmLabel: t("codes.revoke"),
      danger: true,
    });
    if (!ok) return;
    await api.revokeInvitation(treeId, inv.id);
    load();
  }

  const active = (codes ?? []).filter((c) => !c.problem);
  const old = (codes ?? []).filter((c) => c.problem);

  return (
    <section className="codes">
      <div className="codes-head">
        <div>
          <h3 className="codes-title">{t("codes.title")}</h3>
          <p className="hint mb-0">{t("codes.sub")}</p>
        </div>
        {!creating && (
          <button type="button" className="primary sm" onClick={() => setCreating(true)}>
            <Plus size={15} /> {t("codes.create")}
          </button>
        )}
      </div>

      {creating && (
        <form className="codes-form" onSubmit={create}>
          <div className="segmented segmented-tight" role="radiogroup" aria-label={t("codes.role")}>
            <button type="button" role="radio" aria-checked={role === "viewer"} className={role === "viewer" ? "active" : ""} onClick={() => pickRole("viewer")}>
              {t("codes.roleViewer")}
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={role === "editor"}
              className={role === "editor" ? "active" : ""}
              aria-disabled={editorsLocked || undefined}
              // On Gratis this explains why (and what Keluarga adds) instead
              // of sitting there greyed out.
              onClick={() => (editorsLocked ? openUpgradeSheet({ limit: "editors", allowed: null }) : pickRole("editor"))}
            >
              {t("codes.roleEditor")}{editorsLocked ? ` · ${t("upgrade.paid")}` : ""}
            </button>
          </div>
          <p className="hint mt-0">{role === "editor" ? t("codes.editorHint") : t("codes.viewerHint")}</p>

          <div className="field-row">
            <div className="field">
              <label htmlFor={`${uid}-person`}>{t("codes.forWhom")}</label>
              <select id={`${uid}-person`} value={person} onChange={(e) => setPerson(e.target.value ? Number(e.target.value) : "")}>
                <option value="">{t("codes.anyone")}</option>
                {[...people]
                  .filter((p) => !p.claimed_by)
                  .sort((a, b) => a.name.localeCompare(b.name))
                  .map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor={`${uid}-label`}>{t("codes.label")}</label>
              <input id={`${uid}-label`} value={label} onChange={(e) => setLabel(e.target.value)} placeholder={t("codes.labelHint")} />
            </div>
          </div>
          <div className="field-row">
            <div className="field">
              <label htmlFor={`${uid}-uses`}>{t("codes.uses")}</label>
              <select id={`${uid}-uses`} value={uses} onChange={(e) => setUses(e.target.value)}>
                <option value="1">{t("codes.usesN", { n: 1 })}</option>
                <option value="5">{t("codes.usesN", { n: 5 })}</option>
                <option value="20">{t("codes.usesN", { n: 20 })}</option>
                <option value="">{t("codes.usesAny")}</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor={`${uid}-days`}>{t("codes.expires")}</label>
              <select id={`${uid}-days`} value={days} onChange={(e) => setDays(e.target.value)}>
                <option value="7">{t("codes.days", { n: 7 })}</option>
                <option value="30">{t("codes.days", { n: 30 })}</option>
                <option value="90">{t("codes.days", { n: 90 })}</option>
                <option value="">{t("codes.never")}</option>
              </select>
            </div>
          </div>
          <label className="check" htmlFor={`${uid}-approval`}>
            <input id={`${uid}-approval`} type="checkbox" checked={approval} onChange={(e) => setApproval(e.target.checked)} />
            {t("codes.needsApproval")}
          </label>
          <div className="form-actions">
            <button type="button" onClick={() => setCreating(false)}>{t("common.cancel")}</button>
            <button type="submit" className="primary" disabled={busy}>{busy ? t("common.saving") : t("codes.create")}</button>
          </div>
        </form>
      )}

      {codes && active.length === 0 && !creating && <p className="muted text-sm mb-0">{t("codes.none")}</p>}
      <div className="code-list">
        {active.map((inv) => (
          <CodeRow
            key={inv.id}
            inv={inv}
            copied={copied === inv.id}
            onCopy={() => copy(inv)}
            onBig={() => setBig(inv)}
            onRevoke={() => revoke(inv)}
            locale={locale}
          />
        ))}
      </div>
      {old.length > 0 && (
        <button type="button" className="link-btn text-sm" onClick={() => setShowOld((v) => !v)}>
          {showOld ? t("codes.hideOld") : t("codes.showOld", { n: old.length })}
        </button>
      )}
      {showOld && (
        <div className="code-list old">
          {old.map((inv) => (
            <CodeRow key={inv.id} inv={inv} locale={locale} />
          ))}
        </div>
      )}

      {big && <BigCode inv={big} text={message(big)} onClose={() => setBig(null)} />}
    </section>
  );
}

function CodeRow({
  inv,
  copied,
  onCopy,
  onBig,
  onRevoke,
  locale,
}: {
  inv: Invitation;
  copied?: boolean;
  onCopy?: () => void;
  onBig?: () => void;
  onRevoke?: () => void;
  locale: string;
}) {
  const { t } = useI18n();
  const meta = [
    t(inv.role === "editor" ? "codes.roleEditor" : "codes.roleViewer"),
    inv.max_uses != null ? t("codes.usedOf", { used: inv.uses, max: inv.max_uses }) : t("codes.usedAny", { used: inv.uses }),
    inv.expires_at ? t("codes.until", { date: formatDate(inv.expires_at.slice(0, 10), locale) }) : null,
    inv.needs_approval ? t("codes.approvalShort") : null,
    inv.person_name ? t("codes.for", { name: inv.person_name }) : null,
  ].filter(Boolean);
  return (
    <div className={`code-row${inv.problem ? " dead" : ""}`}>
      <div className="grow">
        <div className="code-row-top">
          <span className="code-text num">{inv.display_code}</span>
          {inv.label && <span className="muted text-sm truncate">{inv.label}</span>}
          {inv.problem && <span className="badge">{t(`codes.problem.${inv.problem}`)}</span>}
        </div>
        <div className="muted text-xs">{meta.join(" · ")}</div>
      </div>
      {onCopy && (
        <div className="code-row-actions">
          <button type="button" className="sm" onClick={onCopy} title={t("codes.copyWa")}>
            {copied ? <Check size={14} /> : <MessageCircle size={14} />}
            <span className="hide-sm">{copied ? t("members.copied") : t("codes.copyWa")}</span>
          </button>
          <button type="button" className="icon-btn sm" onClick={onBig} aria-label={t("codes.showBig")} title={t("codes.showBig")}>
            <Maximize2 size={14} />
          </button>
          <button type="button" className="icon-btn sm danger" onClick={onRevoke} aria-label={t("codes.revoke")} title={t("codes.revoke")}>
            <X size={14} />
          </button>
        </div>
      )}
    </div>
  );
}

/** Full-size code and QR, for reading over the phone or projecting at a reunion. */
function BigCode({ inv, text, onClose }: { inv: Invitation; text: string; onClose: () => void }) {
  const { t } = useI18n();
  const [qr, setQr] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    QRCode.toDataURL(joinUrl(inv.code), { margin: 1, width: 360, errorCorrectionLevel: "M" })
      .then(setQr)
      .catch(() => setQr(null));
  }, [inv.code]);
  return (
    <Modal title={t("codes.bigTitle")} subtitle={inv.label || undefined} onClose={onClose}>
      <div className="big-code">
        <div className="big-code-text num" aria-label={inv.display_code}>{inv.display_code}</div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {qr && <img className="big-code-qr" src={qr} alt={t("codes.qrAlt")} width={220} height={220} />}
        <p className="muted text-sm mb-0">{t("codes.bigHint")}</p>
        <code className="share-link-url">{joinUrl(inv.code)}</code>
        <button
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(text);
              setCopied(true);
            } catch {
              /* the code stays on screen to read out */
            }
          }}
        >
          {copied ? <Check size={15} /> : <Copy size={15} />} {copied ? t("members.copied") : t("codes.copyWa")}
        </button>
      </div>
    </Modal>
  );
}
