"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown, Lock, MessageCircle } from "lucide-react";
import { api, isPlanLimit } from "@/lib/api";
import { humanizeError } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";
import { SITE_URL } from "@/lib/site";
import type { Invitation, Person, Relationship, Tree } from "@/lib/types";
import { openUpgradeSheet } from "@/components/billing/UpgradeSheet";
import Button from "@/components/ui/Button";
import Checkbox from "@/components/ui/Checkbox";
import Dialog from "@/components/ui/Dialog";
import { useFeedback } from "@/components/ui/Feedback";
import Field, { Input, Select } from "@/components/ui/Field";
import PersonPicker from "@/components/ui/PersonPicker";
import RadioCardGroup from "@/components/ui/RadioCard";

type Role = "editor" | "viewer";

/** The address a code opens, and the host the message names ("jejaksilsilah.id/join"). */
export const joinLink = (code: string) => `${SITE_URL}/join/${code}`;
const host = () => SITE_URL.replace(/^https?:\/\//, "");

/** The WhatsApp message of an invitation (`codes.waText`). */
export function inviteMessage(inv: Invitation, treeName: string, t: (k: string, v?: Record<string, string | number>) => string) {
  return t("codes.waText", {
    tree: treeName,
    role: t(inv.role === "editor" ? "role.editor" : "role.viewer"),
    link: joinLink(inv.code),
    code: inv.display_code,
    host: host(),
  });
}
export const whatsappHref = (text: string) => `https://wa.me/?text=${encodeURIComponent(text)}`;

/** Copies `text`; when the browser refuses, selects `fallback` so the reader can copy it by hand. */
export async function copyText(text: string, fallback?: HTMLElement | null): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    if (fallback) {
      const range = document.createRange();
      range.selectNodeContents(fallback);
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(range);
    }
    return false;
  }
}

const USES = ["1", "5", "20", ""] as const;
const DAYS = ["7", "30", "90", ""] as const;

/** "Undang kerabat" (Anggota frames 4-6): the role, for whom, the other settings; then the code, its QR and the
 *  message ready for WhatsApp. `shown` opens it on step 2 for an existing code ("Tampilkan besar"). */
export default function InviteDialog({
  open,
  onClose,
  treeId,
  tree,
  shown,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  treeId: number;
  tree: Tree;
  shown: Invitation | null;
  onCreated: (inv: Invitation) => void;
}) {
  const { t } = useI18n();
  const { toast } = useFeedback();
  const uid = useId();
  const editorsLocked = tree.entitlements?.max_editors === 0;
  const [role, setRole] = useState<Role>("viewer");
  const [person, setPerson] = useState<number | null>(null);
  const [more, setMore] = useState(false);
  const [uses, setUses] = useState("20");
  const [usesTouched, setUsesTouched] = useState(false);
  const [days, setDays] = useState("30");
  const [approval, setApproval] = useState(true);
  const [label, setLabel] = useState("");
  const [busy, setBusy] = useState(false);
  const [made, setMade] = useState<Invitation | null>(null);
  const [graph, setGraph] = useState<{ people: Person[]; relationships: Relationship[] } | null>(null);

  // Each opening starts from the defaults.
  useEffect(() => {
    if (!open) return;
    setRole("viewer");
    setPerson(null);
    setMore(false);
    setUses("20");
    setUsesTouched(false);
    setDays("30");
    setApproval(true);
    setLabel("");
    setMade(null);
    if (!shown && !graph) api.getGraph(treeId).then((g) => setGraph({ people: g.people, relationships: g.relationships }), () => setGraph({ people: [], relationships: [] }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const result = shown ?? made;
  const dirty = () => !result && (person != null || label.trim() !== "" || role !== "viewer");

  function choosePerson(id: number | null) {
    setPerson(id);
    if (!usesTouched) setUses(id != null ? "1" : "20");
  }

  async function create() {
    setBusy(true);
    try {
      const inv = await api.createInvitation(treeId, {
        role,
        max_uses: uses ? Number(uses) : null,
        expires_in_days: days ? Number(days) : null,
        needs_approval: approval,
        person,
        label: label.trim(),
      });
      setMade(inv);
      onCreated(inv);
    } catch (err) {
      if (!isPlanLimit(err)) toast({ tone: "error", message: humanizeError(err, t) });
    } finally {
      setBusy(false);
    }
  }

  const claimed = new Map<number, string>(
    (graph?.people ?? []).filter((p) => p.claimed_by != null).map((p) => [p.id, t("invite.claimed")])
  );

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t("invite.title")}
      width={560}
      isDirty={dirty}
      footer={
        result ? (
          <InviteResultFooter inv={result} treeName={tree.name} onDone={onClose} />
        ) : (
          <>
            <Button onClick={onClose}>{t("common.cancel")}</Button>
            <Button variant="filled" loading={busy} onClick={create}>{t("invite.create")}</Button>
          </>
        )
      }
    >
      {result ? (
        <InviteResult inv={result} treeName={tree.name} />
      ) : (
        <div className="invite-form">
          {/* A locked "Kontributor" says why and opens the plans (spec-pages §1.3). */}
          <div
            onClickCapture={(e) => {
              if (editorsLocked && (e.target as HTMLElement).closest(".radio-card.is-off")) {
                e.preventDefault();
                openUpgradeSheet({ limit: "editors", allowed: null });
              }
            }}
          >
            <RadioCardGroup<Role>
              label={t("invite.as")}
              name={`${uid}-role`}
              value={role}
              onChange={setRole}
              options={[
                { value: "viewer", title: t("role.viewer"), text: t("invite.viewerText") },
                editorsLocked
                  ? { value: "editor", title: t("role.editor"), icon: Lock, disabled: true, reason: t("invite.locked") }
                  : { value: "editor", title: t("role.editor"), text: t("invite.editorText") },
              ]}
            />
          </div>
          <div className="invite-person">
            <PersonPicker
              people={graph?.people ?? []}
              relationships={graph?.relationships ?? []}
              label={t("codes.forWhom")}
              placeholder={t("addrel.selectPerson")}
              value={person}
              onChange={choosePerson}
              exclude={claimed}
            />
            <p className="help">{t("invite.forWhomHelp")}</p>
          </div>
          <div className="invite-more">
            <button
              type="button"
              className="disclosure"
              aria-expanded={more}
              aria-controls={`${uid}-more`}
              onClick={() => setMore((v) => !v)}
            >
              {t("invite.more")}
              <ChevronDown className="icon" aria-hidden />
            </button>
            {more && (
              <div id={`${uid}-more`} className="invite-more-body">
                <div className="invite-pair">
                  <Field label={t("codes.uses")} id={`${uid}-uses`}>
                    <Select
                      value={uses}
                      onChange={(e) => {
                        setUses(e.target.value);
                        setUsesTouched(true);
                      }}
                    >
                      {USES.map((u) => (
                        <option key={u} value={u}>{u ? t("codes.usesN", { n: u }) : t("codes.usesAny")}</option>
                      ))}
                    </Select>
                  </Field>
                  <Field label={t("codes.expires")} id={`${uid}-days`}>
                    <Select value={days} onChange={(e) => setDays(e.target.value)}>
                      {DAYS.map((d) => (
                        <option key={d} value={d}>{d ? t("codes.days", { n: d }) : t("codes.never")}</option>
                      ))}
                    </Select>
                  </Field>
                </div>
                <Checkbox checked={approval} onChange={setApproval} label={t("codes.needsApproval")} />
                <Field label={t("codes.label")} id={`${uid}-label`}>
                  <Input value={label} onChange={(e) => setLabel(e.target.value)} placeholder={t("codes.labelHint")} maxLength={100} />
                </Field>
              </div>
            )}
          </div>
        </div>
      )}
    </Dialog>
  );
}

/** Step 2: the code, its QR (drawn on white so it scans in the dark theme) and the message. */
function InviteResult({ inv, treeName }: { inv: Invitation; treeName: string }) {
  const { t } = useI18n();
  const [qr, setQr] = useState<string | null>(null);
  const codeRef = useRef<HTMLParagraphElement>(null);
  // Focus moves to the code once it exists (the dialog stays open between the steps).
  useEffect(() => codeRef.current?.focus(), [inv.id]);
  useEffect(() => {
    let alive = true;
    import("qrcode")
      .then((QR) => QR.toDataURL(joinLink(inv.code), { margin: 0, width: 360, errorCorrectionLevel: "M" }))
      .then((url) => alive && setQr(url), () => alive && setQr(null));
    return () => {
      alive = false;
    };
  }, [inv.code]);
  return (
    <div className="invite-result">
      <p className="code invite-code" ref={codeRef} data-autofocus tabIndex={-1}>{inv.display_code}</p>
      <div className="invite-qr">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {qr ? <img src={qr} alt={t("codes.qrAlt")} width={180} height={180} /> : <span className="invite-qr-slot" aria-hidden />}
      </div>
      <p className="invite-message" id={`invite-message-${inv.id}`}>{inviteMessage(inv, treeName, t)}</p>
    </div>
  );
}

function InviteResultFooter({ inv, treeName, onDone }: { inv: Invitation; treeName: string; onDone: () => void }) {
  const { t } = useI18n();
  const { toast } = useFeedback();
  const text = inviteMessage(inv, treeName, t);
  const block = useRef<HTMLElement | null>(null);
  return (
    <>
      <a className="btn btn-filled btn-lg invite-wa" href={whatsappHref(text)} target="_blank" rel="noopener noreferrer">
        <MessageCircle className="icon" aria-hidden />
        {t("codes.sendWa")}
      </a>
      <Button
        onClick={async () => {
          block.current = document.getElementById(`invite-message-${inv.id}`);
          if (await copyText(text, block.current)) toast({ tone: "success", message: t("codes.copied") });
        }}
      >
        {t("codes.copyMessage")}
      </Button>
      <Button variant="text" onClick={onDone}>{t("invite.done")}</Button>
    </>
  );
}
