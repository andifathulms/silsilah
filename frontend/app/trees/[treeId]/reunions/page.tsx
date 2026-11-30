"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { CalendarPlus, Check, MapPin, Minus, Plus, Trash2, Users } from "lucide-react";
import { api } from "@/lib/api";
import { isAuthenticated } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import type { Reunion, RsvpStatus, Tree } from "@/lib/types";
import TopBar from "@/components/TopBar";
import Modal from "@/components/Modal";
import { useFeedback } from "@/components/ui/Feedback";

export default function ReunionsPage() {
  const params = useParams();
  const router = useRouter();
  const { t } = useI18n();
  const { confirm } = useFeedback();
  const treeId = Number(params.treeId);

  const [tree, setTree] = useState<Tree | null>(null);
  const [data, setData] = useState<{ upcoming: Reunion[]; past: Reunion[] } | null>(null);
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    const [tr, r] = await Promise.all([api.getTree(treeId), api.listReunions(treeId)]);
    setTree(tr);
    setData(r);
  }, [treeId]);

  useEffect(() => {
    if (!isAuthenticated()) {
      router.replace("/login");
      return;
    }
    load().catch(() => {});
  }, [load, router]);

  const canEdit = tree?.my_role === "owner" || tree?.my_role === "editor";
  const hasFeature = !!tree?.entitlements?.reunions;

  function replace(r: Reunion) {
    setData((d) =>
      d ? { upcoming: d.upcoming.map((x) => (x.id === r.id ? r : x)), past: d.past.map((x) => (x.id === r.id ? r : x)) } : d
    );
  }

  async function remove(r: Reunion) {
    const ok = await confirm({
      title: t("reunion.deleteTitle", { title: r.title }),
      body: t("reunion.deleteBody"),
      confirmLabel: t("common.delete"),
      danger: true,
    });
    if (!ok) return;
    await api.deleteReunion(treeId, r.id);
    await load();
  }

  const context = (
    <nav className="ws-crumbs" aria-label="Breadcrumb">
      <Link href="/trees" className="ws-crumb hide-sm">{t("tree.crumbMyTrees")}</Link>
      <span className="ws-sep hide-sm" aria-hidden>/</span>
      <Link href={`/trees/${treeId}`} className="ws-crumb truncate">{tree?.name ?? "…"}</Link>
      <span className="ws-sep" aria-hidden>/</span>
      <span className="ws-title truncate">{t("reunion.title")}</span>
    </nav>
  );

  return (
    <>
      <TopBar context={context} />
      <div className="container reunions">
        <header className="home-head">
          <div>
            <h1 className="home-title">{t("reunion.title")}</h1>
            <p className="muted home-sub">{t("reunion.sub")}</p>
          </div>
          {canEdit && hasFeature && (
            <button className="primary" onClick={() => setCreating(true)}>
              <CalendarPlus size={16} /> {t("reunion.plan")}
            </button>
          )}
        </header>

        {tree && !hasFeature && (
          <section className="card upsell">
            <span className="empty-icon"><Users size={24} /></span>
            <div className="grow">
              <h2 className="card-title">{t("reunion.upsellTitle")}</h2>
              <p className="muted">{t("reunion.upsellText")}</p>
              {tree.my_role === "owner" ? (
                <Link href={`/trees/${treeId}/billing`} className="btn primary">{t("billing.seePlans")}</Link>
              ) : (
                <p className="text-sm mb-0">{t("billing.ownerOnly")}</p>
              )}
            </div>
          </section>
        )}

        {data && data.upcoming.length === 0 && hasFeature && (
          <div className="empty-state">
            <div className="empty-icon"><CalendarPlus size={24} /></div>
            <h2 className="empty-title">{t("reunion.emptyTitle")}</h2>
            <p className="muted">{t("reunion.emptyText")}</p>
          </div>
        )}

        {data && data.upcoming.length > 0 && (
          <div className="reunion-list">
            {data.upcoming.map((r) => (
              <ReunionCard
                key={r.id}
                treeId={treeId}
                reunion={r}
                canEdit={canEdit}
                onChange={replace}
                onDelete={() => remove(r)}
              />
            ))}
          </div>
        )}

        {data && data.past.length > 0 && (
          <section className="reunion-past">
            <span className="label">{t("reunion.past")}</span>
            <ul>
              {data.past.map((r) => (
                <li key={r.id}>
                  <DateChip iso={r.starts_at} small />
                  <span className="grow">{r.title}</span>
                  <span className="muted text-sm num">{t("reunion.attended", { n: r.counts.headcount })}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      {creating && (
        <Modal title={t("reunion.plan")} subtitle={t("reunion.planSub")} onClose={() => setCreating(false)}>
          <ReunionForm
            onCancel={() => setCreating(false)}
            onSave={async (body) => {
              await api.createReunion(treeId, body);
              setCreating(false);
              await load();
            }}
          />
        </Modal>
      )}
    </>
  );
}

function DateChip({ iso, small }: { iso: string; small?: boolean }) {
  const { locale } = useI18n();
  const d = new Date(iso);
  const loc = locale === "id" ? "id-ID" : "en-GB";
  return (
    <span className={`date-chip ${small ? "sm" : ""}`} aria-hidden>
      <span className="date-chip-m">{d.toLocaleDateString(loc, { month: "short" })}</span>
      <span className="date-chip-d num">{d.getDate()}</span>
    </span>
  );
}

function ReunionCard({
  treeId,
  reunion: r,
  canEdit,
  onChange,
  onDelete,
}: {
  treeId: number;
  reunion: Reunion;
  canEdit: boolean;
  onChange: (r: Reunion) => void;
  onDelete: () => void;
}) {
  const { t, locale } = useI18n();
  const [busy, setBusy] = useState(false);
  const [guests, setGuests] = useState(r.my_rsvp?.guests ?? 0);
  const [showWho, setShowWho] = useState(false);
  const when = new Date(r.starts_at).toLocaleString(locale === "id" ? "id-ID" : "en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  async function answer(status: RsvpStatus, g = guests) {
    setBusy(true);
    try {
      onChange(await api.rsvp(treeId, r.id, { status, guests: status === "yes" ? g : 0 }));
    } finally {
      setBusy(false);
    }
  }

  const mine = r.my_rsvp?.status;
  return (
    <article className="card reunion-card">
      <div className="reunion-top">
        <DateChip iso={r.starts_at} />
        <div className="grow">
          <h2 className="reunion-title">{r.title}</h2>
          <p className="muted text-sm mb-0">{when}</p>
          {r.location && (
            <p className="text-sm mb-0 row gap-xs reunion-loc"><MapPin size={14} /> {r.location}</p>
          )}
        </div>
        {canEdit && (
          <button className="icon-btn sm ghost" onClick={onDelete} aria-label={t("common.delete")} title={t("common.delete")}>
            <Trash2 size={15} />
          </button>
        )}
      </div>
      {r.description && <p className="prewrap reunion-desc">{r.description}</p>}

      <div className="reunion-counts num">
        <span><strong>{r.counts.headcount}</strong> {t("reunion.headcount")}</span>
        <span className="muted">{t("reunion.countLine", { yes: r.counts.yes, maybe: r.counts.maybe, no: r.counts.no })}</span>
      </div>

      <div className="rsvp">
        <span className="label">{t("reunion.areYouComing")}</span>
        <div className="rsvp-buttons" role="group" aria-label={t("reunion.areYouComing")}>
          {(["yes", "maybe", "no"] as RsvpStatus[]).map((s) => (
            <button
              key={s}
              className={mine === s ? "primary" : ""}
              aria-pressed={mine === s}
              disabled={busy}
              onClick={() => answer(s)}
            >
              {mine === s && <Check size={15} />} {t(`reunion.rsvp.${s}`)}
            </button>
          ))}
        </div>
        {mine === "yes" && (
          <div className="guests">
            <span className="text-sm">{t("reunion.bringing")}</span>
            <button className="icon-btn sm" aria-label="−" disabled={busy || guests <= 0} onClick={() => { const g = guests - 1; setGuests(g); answer("yes", g); }}>
              <Minus size={14} />
            </button>
            <span className="num guests-n">{guests}</span>
            <button className="icon-btn sm" aria-label="+" disabled={busy || guests >= 20} onClick={() => { const g = guests + 1; setGuests(g); answer("yes", g); }}>
              <Plus size={14} />
            </button>
          </div>
        )}
      </div>

      {r.attendees.length > 0 && (
        <div>
          <button className="pd-disclose" onClick={() => setShowWho((v) => !v)} aria-expanded={showWho}>
            <span>{t("reunion.whoComing")} <span className="muted num">· {r.attendees.length}</span></span>
          </button>
          {showWho && (
            <ul className="attendees">
              {r.attendees.map((a, i) => (
                <li key={i}>
                  <span className="grow truncate">{a.name}</span>
                  <span className="muted text-sm">
                    {t(`reunion.rsvp.${a.status}`)}{a.guests ? ` · +${a.guests}` : ""}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </article>
  );
}

function ReunionForm({
  onSave,
  onCancel,
}: {
  onSave: (body: Partial<Reunion>) => Promise<void>;
  onCancel: () => void;
}) {
  const { t } = useI18n();
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("10:00");
  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        try {
          await onSave({ title, location, description, starts_at: new Date(`${date}T${time}`).toISOString() });
        } catch (err) {
          setError(err instanceof Error ? err.message : t("feedback.failed"));
          setBusy(false);
        }
      }}
    >
      <div className="field">
        <label htmlFor="rn-title">{t("reunion.fTitle")}</label>
        <input id="rn-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t("reunion.fTitlePh")} required maxLength={200} />
      </div>
      <div className="field-row">
        <div className="field">
          <label htmlFor="rn-date">{t("reunion.fDate")}</label>
          <input id="rn-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
        </div>
        <div className="field">
          <label htmlFor="rn-time">{t("reunion.fTime")}</label>
          <input id="rn-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} required />
        </div>
      </div>
      <div className="field">
        <label htmlFor="rn-loc">{t("reunion.fPlace")}</label>
        <input id="rn-loc" value={location} onChange={(e) => setLocation(e.target.value)} maxLength={300} />
      </div>
      <div className="field">
        <label htmlFor="rn-desc">{t("reunion.fDesc")}</label>
        <textarea id="rn-desc" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder={t("reunion.fDescPh")} />
      </div>
      {error && <div className="error">{error}</div>}
      <div className="form-actions">
        <button type="button" onClick={onCancel}>{t("common.cancel")}</button>
        <button className="primary" type="submit" disabled={busy}>{t("reunion.create")}</button>
      </div>
    </form>
  );
}
