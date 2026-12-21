"use client";

import { useState } from "react";
import { CircleAlert, Sprout, UserPlus } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/states/EmptyState";
import Skeleton from "@/components/ui/states/Skeleton";

const W = "var(--node-w)";
const H = "var(--node-h)";
/** Row tops: 96, then 80 px between rows (BOARDS Mulai frame 8). */
const ROW = (n: number) => `calc(96px + ${n} * (${H} + 80px))`;
const box = (left: string, top: string) => ({ left: `calc(${left})`, top });
const line = (left: string, top: string, width: string, height: string) => ({ left: `calc(${left})`, top, width, height });

/** The tree while it loads: two, three and two cards with the lines between the rows; only the skeleton pulse moves. */
export function WorkspaceSkeleton() {
  const boxes = [
    box(`50% - ${W} - 20px`, ROW(0)),
    box("50% + 20px", ROW(0)),
    box(`50% - 1.5 * ${W} - 34px`, ROW(1)),
    box(`50% - 0.5 * ${W}`, ROW(1)),
    box(`50% + 0.5 * ${W} + 34px`, ROW(1)),
    box(`50% - ${W} - 17px`, ROW(2)),
    box("50% + 17px", ROW(2)),
  ];
  const gap1 = `calc(${ROW(0)} + ${H})`;
  const gap2 = `calc(${ROW(1)} + ${H})`;
  const lines = [
    // row 1 → row 2: stem, bar over the three, a drop into each
    line("50% - 1px", gap1, "2px", "40px"),
    line(`50% - ${W} - 34px`, `calc(${gap1} + 40px)`, `calc(2 * ${W} + 68px)`, "2px"),
    line(`50% - ${W} - 34px - 1px`, `calc(${gap1} + 40px)`, "2px", "40px"),
    line("50% - 1px", `calc(${gap1} + 40px)`, "2px", "40px"),
    line(`50% + ${W} + 34px - 1px`, `calc(${gap1} + 40px)`, "2px", "40px"),
    // the middle one → row 3
    line("50% - 1px", gap2, "2px", "40px"),
    line(`50% - 0.5 * ${W} - 17px`, `calc(${gap2} + 40px)`, `calc(${W} + 34px)`, "2px"),
    line(`50% - 0.5 * ${W} - 17px - 1px`, `calc(${gap2} + 40px)`, "2px", "40px"),
    line(`50% + 0.5 * ${W} + 17px - 1px`, `calc(${gap2} + 40px)`, "2px", "40px"),
  ];
  return (
    <div className="wk-skel" aria-hidden>
      {lines.map((s, i) => <span key={`l${i}`} className="wk-skel-line" style={s} />)}
      {boxes.map((s, i) => (
        <span key={`b${i}`} style={s}>
          <Skeleton width={W} height={H} radius="md" />
        </span>
      ))}
    </div>
  );
}

/** The panel while the tree loads: the avatar, the name, the facts, four rows. */
export function PanelSkeleton() {
  return (
    <div className="pv" aria-hidden>
      <div className="pv-who">
        <Skeleton width={64} height={64} radius="lg" />
        <div style={{ display: "grid", gap: "var(--s-3)" }}>
          <Skeleton width={160} height={24} />
          <Skeleton width={240} height={14} />
        </div>
      </div>
      <div style={{ display: "grid", gap: "var(--s-3)" }}>
        {[0, 1, 2, 3].map((i) => <Skeleton key={i} width="100%" height={40} radius="md" />)}
      </div>
    </div>
  );
}

/** The tree could not be loaded (`error`), or this account may not open it (`denied`). */
export function WorkspaceError({ denied, onRetry }: { denied: boolean; onRetry: () => Promise<void> }) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  return (
    <div className="wk-state">
      <div>
        {!denied && <CircleAlert size={24} aria-hidden className="wk-state-icon" />}
        <h2>{t(denied ? "workspace.noAccessTitle" : "workspace.errorTitle")}</h2>
        <p>{t(denied ? "workspace.noAccessBody" : "workspace.errorBody")}</p>
        {denied ? (
          <Button href="/trees">{t("workspace.backToTrees")}</Button>
        ) : (
          <Button
            variant="filled"
            loading={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await onRetry();
              } finally {
                setBusy(false);
              }
            }}
          >
            {t("common.retry")}
          </Button>
        )}
      </div>
    </div>
  );
}

/** A tree without people: members who can write get today's onboarding (phase 04 rewrites it); everyone else learns
 *  that the owner is setting it up. */
export function EmptyTree({ writes, onGuided, onAddSelf }: { writes: boolean; onGuided: () => void; onAddSelf: () => void }) {
  const { t } = useI18n();
  if (!writes) {
    return (
      <div className="wk-state">
        <EmptyState title={t("workspace.emptyTitle")} body={t("workspace.emptyBody")} />
      </div>
    );
  }
  return (
    <div className="onboarding">
      <div className="empty-icon"><Sprout size={26} /></div>
      <h2 className="onboarding-title">{t("tree.onboardTitle")}</h2>
      <p className="muted onboarding-text">{t("tree.onboardText")}</p>
      <button className="primary" onClick={onGuided}>
        <UserPlus size={16} /> {t("guided.start")}
      </button>
      <button className="ghost" onClick={onAddSelf}>{t("tree.startSelf")}</button>
      <ol className="onboarding-steps">
        <li>{t("tree.step1")}</li>
        <li>{t("tree.step2")}</li>
        <li>{t("tree.step3")}</li>
      </ol>
    </div>
  );
}
