"use client";

import { useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CircleAlert, Download, FileText, LoaderCircle, Upload } from "lucide-react";
import { ApiError, api, downloadGedcom, isPlanLimit, type GedcomResult } from "@/lib/api";
import { humanizeError } from "@/lib/errors";
import { countGedcomPeople, treeNameFromFile } from "@/lib/gedcom";
import { useI18n } from "@/lib/i18n";
import { productLabel } from "@/lib/products";
import type { PlanLimitDetail, Tree } from "@/lib/types";
import Button from "@/components/ui/Button";
import Dialog from "@/components/ui/Dialog";
import RadioGroup from "@/components/ui/Radio";
import StatusPill from "@/components/ui/StatusPill";
import ErrorState from "@/components/ui/states/ErrorState";
import Skeleton from "@/components/ui/states/Skeleton";

interface Props {
  open: boolean;
  onClose(): void;
  tree: Pick<Tree, "id" | "name">;
  /** Import writes many people at once: only the owner, in approval-mode trees. */
  canImport: boolean;
  onImported(): void;
}

type Target = "new" | "this";
type State = "empty" | "checking" | "preview" | "importing" | "done" | "failed";

/** The most notes listed before "dan {rest} lagi". */
const MAX_NOTES = 20;

/**
 * "Impor & ekspor" (spec-editor §4.19): export the tree as GEDCOM; import a file after a dry run has shown what it
 * holds, into a new tree (the default) or this one. While an import runs the dialog stays open.
 */
export default function DataPanel({ open, onClose, tree, canImport, onImported }: Props) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [state, setState] = useState<State>("empty");
  const [target, setTarget] = useState<Target>("new");
  const [file, setFile] = useState<File | null>(null);
  const [people, setPeople] = useState(0);
  const [result, setResult] = useState<GedcomResult | null>(null);
  const [limit, setLimit] = useState<PlanLimitDetail | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [failedStep, setFailedStep] = useState<"preview" | "import">("preview");
  const [exportError, setExportError] = useState<string | null>(null);
  const [createdId, setCreatedId] = useState<number | null>(null);
  const run = useRef(0);
  const planId = useId();
  // Each opening starts afresh (state adjusted while rendering, not in an effect).
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open && state !== "importing") {
      setState("empty");
      setTarget("new");
      setFile(null);
      setResult(null);
      setLimit(null);
      setError(null);
      setExportError(null);
      setCreatedId(null);
    }
  }

  const name = file ? treeNameFromFile(file.name) || t("data.fallbackName") : "";

  async function exportGed() {
    setExportError(null);
    try {
      await downloadGedcom(tree.id, tree.name);
    } catch (err) {
      setExportError(humanizeError(err, t));
    }
  }

  async function preview(f: File, to: Target) {
    const mine = ++run.current;
    setState("checking");
    setResult(null);
    setLimit(null);
    setError(null);
    try {
      setPeople(countGedcomPeople(await f.text()));
      const res = await api.previewGedcom(tree.id, f, to);
      if (mine !== run.current) return;
      setResult(res);
      setState("preview");
    } catch (err) {
      if (mine !== run.current) return;
      if (isPlanLimit(err)) {
        setLimit(err.data);
        setState("preview");
        return;
      }
      setError(err);
      setFailedStep("preview");
      setState("failed");
    }
  }

  function choose(f: File | null) {
    if (input.current) input.current.value = "";
    if (!f) return;
    setFile(f);
    void preview(f, target);
  }

  function changeTarget(to: Target) {
    setTarget(to);
    if (file) void preview(file, to);
  }

  async function doImport() {
    if (!file) return;
    setState("importing");
    setError(null);
    try {
      let into = tree.id;
      if (target === "new") {
        const created = await api.createTree(name);
        into = created.id;
        try {
          setResult(await api.importGedcom(created.id, file));
        } catch (err) {
          await api.deleteTree(created.id).catch(() => undefined);
          throw err;
        }
        setCreatedId(into);
      } else {
        setResult(await api.importGedcom(into, file));
        onImported();
      }
      setState("done");
    } catch (err) {
      if (isPlanLimit(err)) {
        setLimit(err.data);
        setState("preview");
        return;
      }
      setError(err);
      setFailedStep("import");
      setState("failed");
    }
  }

  function retry() {
    if (failedStep === "import") void doImport();
    else if (file) void preview(file, target);
  }

  function seeInTree() {
    if (createdId != null) router.push(`/trees/${createdId}`);
    onClose();
  }

  const fileRow = file && (
    <div className="gd-file">
      <FileText size={20} aria-hidden />
      <span className="gd-file-name">{file.name}</span>
      {state !== "importing" && (
        <Button variant="text" size={48} onClick={() => input.current?.click()}>{t("data.change")}</Button>
      )}
    </div>
  );

  const planLine = limit && (
    <div className="gd-plan">
      <p className="gd-plan-line" id={planId}>
        <CircleAlert size={16} aria-hidden />
        <span>
          {limit.limit === "generations"
            ? t("data.planGenerations", { plan: productLabel(limit.plan, locale), max: limit.allowed ?? 0 })
            : t("data.planPeople", { plan: productLabel(limit.plan, locale), max: limit.allowed ?? 0, n: people })}
        </span>
      </p>
      {target === "this" ? (
        <Button variant="text" size={48} href={`/trees/${tree.id}/billing`}>{t("data.seePlans")}</Button>
      ) : (
        <p className="gd-help">{t("data.planNewTree")}</p>
      )}
    </div>
  );

  const warnings = result?.warnings ?? [];
  const notes = warnings.length > 0 && (
    <details className="gd-notes">
      <summary>{t("data.notes", { k: warnings.length })}</summary>
      <ul>
        {warnings.slice(0, MAX_NOTES).map((w, i) => (
          <li key={i}>
            {w.people.join(locale === "id" ? " dan " : " and ")}:{" "}
            {humanizeError(new ApiError(w.code, 400, { code: w.code, params: w.params }), t)}
          </li>
        ))}
        {warnings.length > MAX_NOTES && <li>{t("data.more", { rest: warnings.length - MAX_NOTES })}</li>}
      </ul>
    </details>
  );

  let body: React.ReactNode = null;
  let footer: React.ReactNode = null;
  if (canImport) {
    if (state === "empty" || state === "checking" || state === "preview" || state === "failed") {
      body = (
        <>
          <p className="gd-help">{t("data.importHelp")}</p>
          <RadioGroup<Target>
            label={t("data.target")}
            value={target}
            onChange={changeTarget}
            options={[
              { value: "new", label: t("data.targetNew"), help: file ? t("data.targetNewHelp", { name }) : undefined },
              { value: "this", label: t("data.targetThis"), help: t("data.targetThisHelp") },
            ]}
          />
          {!file && (
            <Button variant="outline" icon={Upload} onClick={() => input.current?.click()}>{t("data.choose")}</Button>
          )}
          {fileRow}
          {state === "checking" && (
            <>
              <Skeleton height={24} />
              <p role="status" className="gd-help">{t("data.checking")}</p>
            </>
          )}
          {state === "preview" && result && !limit && (
            <>
              <p className="gd-counts">
                {t("data.counts", { n: result.people_imported, m: result.relationships_imported })}
                {result.skipped > 0 && t("data.countsSkipped", { k: result.skipped })}
              </p>
              <p className="gd-help">{t("data.datesKept")}</p>
              {notes}
            </>
          )}
          {state === "preview" && planLine}
          {state === "failed" && <ErrorState level="section" error={error} onRetry={retry} />}
        </>
      );
      if (state === "checking" || state === "preview") {
        const n = result?.people_imported ?? people;
        footer = (
          <Button
            variant="filled"
            disabled={state === "checking" || !!limit}
            keepFocus={!!limit}
            aria-describedby={limit ? planId : undefined}
            onClick={() => void doImport()}
          >
            {state === "checking" ? t("data.import") : t("data.submit", { n })}
          </Button>
        );
      }
    } else if (state === "importing") {
      body = (
        <>
          {fileRow}
          <p className="gd-busy" role="status">
            <LoaderCircle className="spinner" size={20} aria-hidden />
            <span>{t("data.importing")}</span>
          </p>
        </>
      );
      footer = <Button variant="filled" loading>{t("data.submit", { n: result?.people_imported ?? people })}</Button>;
    } else if (state === "done" && result) {
      body = (
        <>
          <StatusPill status="success">{t("data.done")}</StatusPill>
          <p>
            {t("data.doneCounts", { n: result.people_imported, m: result.relationships_imported })}
            {result.skipped > 0 && t("data.doneSkipped", { k: result.skipped })}
          </p>
        </>
      );
      footer = <Button variant="filled" onClick={seeInTree}>{t("data.seeInTree")}</Button>;
    }
  }

  return (
    <Dialog
      open={open}
      onClose={() => {
        if (state !== "importing") onClose();
      }}
      title={t("data.title")}
      width={560}
      footer={footer}
    >
      <div className="gd">
        <section className="gd-section">
          <h3>{t("data.export")}</h3>
          <Button variant="outline" icon={Download} onClick={() => void exportGed()}>{t("data.download")}</Button>
          {exportError && <p className="gd-error" role="alert">{exportError}</p>}
          <p className="gd-help">{t("data.exportHelp")}</p>
        </section>
        <section className="gd-section">
          <h3>{t("data.import")}</h3>
          {canImport ? body : <p className="gd-admin">{t("data.adminOnly")}</p>}
          <input
            ref={input}
            type="file"
            accept=".ged,text/plain"
            className="sr-only"
            tabIndex={-1}
            aria-label={t("data.choose")}
            onChange={(e) => choose(e.target.files?.[0] ?? null)}
          />
        </section>
      </div>
    </Dialog>
  );
}
