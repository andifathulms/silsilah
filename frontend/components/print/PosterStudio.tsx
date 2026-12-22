"use client";

import { useCallback, useDeferredValue, useEffect, useMemo, useState } from "react";
import { Check, CircleAlert, Copy, Download, Info, SlidersHorizontal } from "lucide-react";
import Button from "@/components/ui/Button";
import Dialog from "@/components/ui/Dialog";
import { useFeedback } from "@/components/ui/Feedback";
import PageHeader from "@/components/ui/PageHeader";
import { copyText } from "@/components/billing/PatunganList";
import { dayLong, todayIso } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import { defaultRoot, familyGraph } from "@/lib/lineage";
import {
  cannotPrint, fromQuery, pointText, posterPeople, readability, settled, sheetFit, toQuery, type PosterOptions as Options,
} from "@/lib/poster";
import { layoutRanks } from "@/lib/ranks";
import { computePedigreeLayout, computeTreeLayout, GEOMETRY_FULL } from "@/lib/tree-layout";
import type { Coparent, Person, PrintOrder, Relationship, ShareLink, Tree } from "@/lib/types";
import PosterOptions from "./PosterOptions";
import PosterSheet, { RAIL_PX } from "./PosterSheet";
import PrintOrders from "./PrintOrders";

/** Over this many drawn people the preview is drawn after the controls (a deferred value). */
const BIG = 300;

export interface PosterStudioProps {
  tree: Tree;
  people: Person[];
  relationships: Relationship[];
  coparents: Coparent[];
  links: ShareLink[];
  /** The tree's print orders (null while loading), and their load error. */
  orders: PrintOrder[] | null;
  ordersError: unknown;
  onRetryOrders: () => void;
}

/** The poster studio (07 Task 30, Paket frame 8; DECISIONS §12.19: no ordering, "Unduh PDF" is the one action). */
export default function PosterStudio({ tree, people: allPeople, relationships: allRels, coparents, links, orders, ordersError, onRetryOrders }: PosterStudioProps) {
  const { t, locale } = useI18n();
  const { toast } = useFeedback();
  const { people, relationships } = useMemo(() => settled(allPeople, allRels), [allPeople, allRels]);
  const writer = tree.my_role === "owner" || tree.my_role === "editor";
  const owner = tree.my_role === "owner";
  const graph = useMemo(() => familyGraph(people, relationships), [people, relationships]);
  const known = useMemo(() => new Set(people.map((p) => p.id)), [people]);
  const root = useMemo(() => {
    const main = tree.main_root != null && known.has(tree.main_root) ? tree.main_root : null;
    return main ?? defaultRoot(graph);
  }, [tree.main_root, known, graph]);
  const you = tree.my_person != null && known.has(tree.my_person) ? tree.my_person : null;
  const shareLink = links.find((l) => l.scope === "whole_tree") ?? null;
  const hasPhotos = people.some((p) => !!p.photo);
  const dariFor = useCallback((isi: Options["isi"]) => (isi === "leluhur" ? you ?? root : root), [you, root]);
  const defaults = useMemo<Options>(() => ({
    isi: "semua", dari: root, gen: null, ukuran: "a2", arah: "auto", judul: tree.name, sub: "",
    tahun: true, foto: hasPhotos, panggilan: false, qr: !!shareLink,
  }), [root, tree.name, hasPhotos, shareLink]);
  const defaultsOf = useCallback((o: Options): Options => ({ ...defaults, dari: dariFor(o.isi) }), [defaults, dariFor]);

  // The options live in the URL (only what differs from the defaults), read once on load.
  const [opts, setOpts] = useState<Options>(defaults);
  const [picks, setPicks] = useState<{ keturunan: number | null; leluhur: number | null }>({ keturunan: root, leluhur: you ?? root });
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (ready) return;
    const q = new URLSearchParams(window.location.search);
    const read = fromQuery(q, { ...defaults, dari: null });
    if (read.dari == null || !known.has(read.dari)) read.dari = dariFor(read.isi);
    if (read.isi !== "semua") setPicks((p) => ({ ...p, [read.isi]: read.dari }));
    setOpts(read);
    setReady(true);
  }, [ready, defaults, known, dariFor]);
  useEffect(() => {
    if (!ready) return;
    const q = new URLSearchParams(toQuery(opts, defaultsOf(opts))).toString();
    window.history.replaceState(window.history.state, "", `${window.location.pathname}${q ? `?${q}` : ""}`);
  }, [opts, ready, defaultsOf]);

  const change = (patch: Partial<Options>) =>
    setOpts((o) => {
      const next = { ...o, ...patch };
      if (patch.isi && patch.isi !== o.isi) {
        next.dari = patch.isi === "semua" ? root : picks[patch.isi] ?? dariFor(patch.isi);
        next.gen = null;
      }
      return next;
    });
  const pick = (isi: "keturunan" | "leluhur", id: number | null) => {
    setPicks((p) => ({ ...p, [isi]: id }));
    if (id != null) setOpts((o) => (o.isi === isi ? { ...o, dari: id, gen: null } : o));
  };

  // What the sheet draws, after the controls when the tree is large (07 Task 30.5).
  const deferred = useDeferredValue(opts);
  const view = people.length > BIG ? deferred : opts;
  const chosen = useMemo(() => posterPeople(people, relationships, view), [people, relationships, view]);
  const layout = useMemo(() => {
    const ps = people.filter((p) => chosen.ids.has(p.id));
    const rs = relationships.filter((r) => chosen.ids.has(r.person_a) && chosen.ids.has(r.person_b));
    if (view.isi === "leluhur" && view.dari != null && chosen.ids.has(view.dari))
      return computePedigreeLayout(ps, rs, view.dari, { geometry: GEOMETRY_FULL });
    return computeTreeLayout(ps, rs, { geometry: GEOMETRY_FULL, ranks: layoutRanks({ people: ps, relationships: rs, coparents }) });
  }, [people, relationships, coparents, chosen, view.isi, view.dari]);
  const qrOn = view.qr && !!shareLink;
  const fit = useMemo(() => sheetFit({ width: layout.width + RAIL_PX, height: layout.height }, view.ukuran, view.arah, qrOn),
    [layout, view.ukuran, view.arah, qrOn]);
  const legible = readability(fit.namePt);
  // Nicknames: the drawing's names carry them; the layout is unchanged.
  const drawn = useMemo(() => new Map(people.map((p) => [p.id,
    view.panggilan && p.nickname?.trim() ? { ...p, name: `${p.name} “${p.nickname.trim()}”` } : p])), [people, view.panggilan]);
  const photos = useMemo(() => (view.foto && hasPhotos
    ? new Map(people.filter((p) => p.photo && chosen.ids.has(p.id)).map((p) => [p.id, p.photo!])) : undefined),
  [view.foto, hasPhotos, people, chosen]);

  // "Now" and the QR code exist only after mount (server and client HTML match).
  const [today, setToday] = useState<string | null>(null);
  const [inApp, setInApp] = useState(false);
  const [qr, setQr] = useState<string | null>(null);
  useEffect(() => {
    setToday(todayIso());
    setInApp(cannotPrint(navigator.userAgent));
  }, []);
  useEffect(() => {
    if (!shareLink) return;
    let alive = true;
    import("qrcode")
      .then((QR) => QR.toDataURL(`${window.location.origin}/share/${shareLink.token}`, { margin: 0, width: 360, errorCorrectionLevel: "M" }))
      .then((url) => alive && setQr(url), () => alive && setQr(null));
    return () => {
      alive = false;
    };
  }, [shareLink]);

  const date = today ? dayLong(today, locale) : "";
  const footer = tree.entitlements?.branding
    ? t("poster.footerBrand", { tree: tree.name, date })
    : t("poster.footer", { date });
  const watermark = tree.entitlements?.hd_export ? null : t("poster.watermark");
  const paper = t(`poster.paper.${view.ukuran}`);
  const dir = t(`poster.dirWord.${fit.landscape ? "mendatar" : "tegak"}`);
  const title = view.judul.trim() || tree.name;
  const [adjust, setAdjust] = useState(false);
  const [notice, setNotice] = useState(false);

  const download = () => {
    if (inApp) setNotice(true);
    else window.print();
  };
  const sheetProps = {
    layout, people: drawn, relationships, fit, title, subtitle: view.sub.trim(), footer, qr: qrOn ? qr : null, watermark,
    locale, privateMarks: writer, years: view.tahun,
  };
  const options = (
    <PosterOptions options={opts} picks={picks} onChange={change} onPick={pick} generations={chosen.generations}
      people={people} relationships={relationships} youId={you} hasPhotos={hasPhotos} hasLink={!!shareLink} />
  );
  const downloadButton = (block?: boolean) => (
    <Button variant="filled" icon={Download} fullWidth={block} size={block ? 56 : 48} onClick={download}>{t("poster.download")}</Button>
  );
  const notes = (
    <div className="poster-notes">
      {notice ? (
        <div className="poster-inapp" role="status">
          <Info className="icon" aria-hidden />
          <p>{t("poster.inApp")}</p>
          <Button icon={Copy} onClick={async () => {
            const ok = await copyText(window.location.href);
            toast(ok ? { tone: "success", message: t("poster.pageCopied") } : { tone: "error", message: t("billing.copyFailed") });
          }}>{t("poster.copyPage")}</Button>
        </div>
      ) : (
        <p className="poster-hint">{t("poster.printHint")}</p>
      )}
      {watermark && (
        <p className="poster-hint">
          {t("poster.watermarkNote")}
          {owner && <> <Button variant="text" href={`/trees/${tree.id}/billing`}>{t("billing.seePlans")}</Button></>}
        </p>
      )}
    </div>
  );

  return (
    <>
      <div className="poster-top">
        <PageHeader title={t("poster.title")} subtitle={t("poster.lede")}
          actions={<div className="poster-actions">{downloadButton()}{notes}</div>} />
      </div>
      <div className="poster-studio">
        <aside className="poster-side only-wide" aria-label={t("poster.options")}>
          <div className="card poster-card">{options}</div>
        </aside>
        <section className="poster-preview" aria-label={t("poster.title")}>
          <div className="poster-stage">
            <PosterSheet key={`${view.ukuran}-${fit.landscape}`} mode="screen" {...sheetProps}
              label={t("poster.sheetLabel", { title, paper, dir })} />
          </div>
          <p className="poster-paper-line">{t("poster.paperLine", { paper, dir })}</p>
          <p className={`poster-legible is-${legible}`}>
            {legible === "good" ? <Check className="icon" aria-hidden /> : <CircleAlert className="icon" aria-hidden />}
            <span>{legible === "tooSmall" ? t("poster.tooSmall") : t(`poster.${legible}`, { n: pointText(fit.namePt, locale) })}</span>
          </p>
        </section>
        <div className="poster-narrow">
          {notes}
          <Button icon={SlidersHorizontal} fullWidth onClick={() => setAdjust(true)}>{t("poster.adjust")}</Button>
        </div>
      </div>
      <PrintOrders orders={orders} error={ordersError} onRetry={onRetryOrders} />
      <div className="poster-bar">{downloadButton(true)}</div>
      <Dialog open={adjust} onClose={() => setAdjust(false)} title={t("poster.adjust")} width={560}
        footer={<Button variant="filled" onClick={() => setAdjust(false)}>{t("poster.done")}</Button>}>
        {adjust && options}
      </Dialog>
      <PosterSheet mode="print" {...sheetProps} photos={photos} />
    </>
  );
}
