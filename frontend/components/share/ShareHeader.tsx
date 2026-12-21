"use client";

import { ArrowRight, Check, Ellipsis, Eye, EyeOff, Info, Languages, Link as LinkIcon, MessageCircle, Sprout, UserPlus, UserRound, UserRoundX } from "lucide-react";
import Mark from "@/components/brand/Mark";
import Wordmark from "@/components/brand/Wordmark";
import LanguageChoice from "@/components/chrome/LanguageChoice";
import type { TreeViewMode } from "@/components/tree-view/TreeView";
import { useFeedback } from "@/components/ui/Feedback";
import IconButton from "@/components/ui/IconButton";
import Menu, { MenuItem, MenuLabel, MenuSeparator } from "@/components/ui/Menu";
import SearchField from "@/components/ui/SearchField";
import { useBreakpoint } from "@/lib/breakpoints";
import { useI18n } from "@/lib/i18n";
import { fullName } from "@/lib/people";
import { markSeen } from "@/lib/share-seen";
import { treeWords } from "@/lib/tree-words";
import { useShare } from "./ShareState";

const VIEWS: TreeViewMode[] = ["lineage", "all", "ancestors", "descendants"];

/** The share page's top bar (05 Task 14; boards Share-phone frame 3, Share-desktop frame 2). */
export default function ShareHeader() {
  const { t, locale, setLocale } = useI18n();
  const { toast } = useFeedback();
  const s = useShare();
  const bp = useBreakpoint();
  const home = locale === "en" ? "/en" : "/";
  const { summary } = s;
  const meta =
    bp === "desktop" && summary.since != null
      ? t("cover.stats", { people: summary.people, gens: summary.generations, since: summary.since })
      : t("cover.statsNoSince", { people: summary.people, gens: summary.generations });
  const me = s.me != null ? s.graph.byId.get(s.me) : undefined;
  const words = treeWords(locale);

  const copyTree = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/share/${s.token}`);
      toast({ message: t("spub.copied"), tone: "success" });
    } catch {
      /* no clipboard: nothing to say */
    }
  };
  const aboutTree = async () => {
    await markSeen(s.token, false);
    window.location.assign(`/share/${s.token}`);
  };
  /** Choosing the view that is already on starts it again from the person now selected (03's rule). */
  const pickView = (v: TreeViewMode) => {
    if (s.view !== "pohon") s.setView("pohon");
    s.setMode(v);
  };

  return (
    <header className="share-bar" data-testid="site-header">
      {bp === "desktop" ? (
        <>
          <Wordmark href={home} />
          <span className="share-divider" aria-hidden />
        </>
      ) : (
        <a className="share-mark" href={home} aria-label={t("brand.home")}>
          <Mark size={28} />
        </a>
      )}
      <div className="share-names">
        {s.cover === "gone" ? <h1 className="share-name">{summary.tree_name}</h1> : <p className="share-name">{summary.tree_name}</p>}
        <p className="share-meta num">{meta}</p>
      </div>
      <div className="share-tools">
        {bp === "desktop" ? (
          <SearchField placeholder={t("search.placeholder")} kbd narrow onOpen={() => s.open("search")} />
        ) : (
          <IconButton kind="search" label={t("spub.search")} onClick={() => s.open("search")} />
        )}
        {bp === "tablet" && <LanguageChoice variant="button" />}
        {bp === "desktop" && <LanguageChoice variant="segmented" />}
        <Menu
          label={t("menu.label")}
          trigger={<Ellipsis className="icon" aria-hidden />}
          triggerClassName="icon-btn is-48"
          testId="more-button"
        >
          {s.view === "pohon" && (
            <>
              <MenuLabel>{t("view.label")}</MenuLabel>
              {VIEWS.map((v) => (
                <MenuItem
                  key={v}
                  checked={s.mode === v}
                  icon={<span className="menu-check" aria-hidden>{s.mode === v && <Check size={16} />}</span>}
                  onSelect={() => pickView(v)}
                >
                  {words.views[v]}
                </MenuItem>
              ))}
              <MenuSeparator />
            </>
          )}
          {!s.support && !me && (
            <MenuItem icon={<UserRound size={20} aria-hidden />} onSelect={() => s.open("picker")}>{t("menu.whoAmI")}</MenuItem>
          )}
          {me && (
            <>
              <MenuItem icon={<UserRoundX size={20} aria-hidden />} onSelect={() => s.setMe(null)}>
                {t("menu.notMe", { name: fullName(me) })}
              </MenuItem>
              <MenuItem
                icon={s.captions ? <EyeOff size={20} aria-hidden /> : <Eye size={20} aria-hidden />}
                onSelect={() => s.setCaptions(!s.captions)}
              >
                {t(s.captions ? "menu.hideCaptions" : "menu.showCaptions")}
              </MenuItem>
            </>
          )}
          <MenuItem icon={<LinkIcon size={20} aria-hidden />} onSelect={() => void copyTree()}>{t("menu.copyTree")}</MenuItem>
          {!s.support && s.summary.allow_join && s.membership !== "member" && (
            <MenuItem icon={<UserPlus size={20} aria-hidden />} onSelect={() => s.open("join")}>{t("ask.button")}</MenuItem>
          )}
          {!s.support && (
            <MenuItem icon={<MessageCircle size={20} aria-hidden />} onSelect={() => s.open("fix")}>{t("fix.menu")}</MenuItem>
          )}
          <MenuItem icon={<Info size={20} aria-hidden />} onSelect={() => void aboutTree()}>{t("menu.aboutTree")}</MenuItem>
          {bp === "phone" && (
            <MenuItem icon={<Languages size={20} aria-hidden />} onSelect={() => setLocale(locale === "id" ? "en" : "id")}>
              {t(locale === "id" ? "menu.langEn" : "menu.langId")}
            </MenuItem>
          )}
          <MenuItem icon={<Sprout size={20} aria-hidden />} href={home}>{t("menu.about")}</MenuItem>
        </Menu>
        {bp === "desktop" && (
          <a className="btn btn-text share-cta" href={home}>
            {t("spub.cta")}
            <ArrowRight className="icon" aria-hidden />
          </a>
        )}
      </div>
    </header>
  );
}

