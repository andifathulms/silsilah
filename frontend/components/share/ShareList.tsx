import { ArrowDown } from "lucide-react";
import GenderGlyph from "@/components/ui/GenderGlyph";
import Tag from "@/components/ui/Tag";
import { lifespan } from "@/lib/format";
import { shareT } from "@/lib/i18n-share";
import { drawnParents, familyGraph } from "@/lib/lineage";
import type { Locale } from "@/lib/locale";
import { fullName } from "@/lib/people";
import { roman, shareList } from "@/lib/share-list";
import type { PublicPerson, PublicShare } from "@/lib/types";

export interface ShareListProps {
  payload: PublicShare;
  rootId: number | null;
  locale: Locale;
  /** A support session with the whole tree: the adopted child's line says so. */
  members?: boolean;
  selectedId?: number | null;
  meId?: number | null;
  onSelect?: (id: number) => void;
  /** Relation words for living people, once "Anda" is picked. */
  words?: Map<number, string>;
}

/**
 * "Daftar" (05 Task 15; board Share-phone frame 7; spec-share §1.5): the same tree as text, by generation, complete
 * without JavaScript. No hooks and no browser APIs: the server renders it for `?v=daftar`, the client the same.
 * No marriage words: a visitor never reads "cerai" or "istri ke-2" here.
 */
export default function ShareList({ payload, rootId, locale, members = false, selectedId, meId, onSelect, words }: ShareListProps) {
  const t = shareT(locale);
  const g = familyGraph(payload.people, payload.relationships);
  const gens = shareList(payload.people, payload.relationships, payload.coparents ?? [], (id) => drawnParents(g, id), rootId);
  const byId = new Map(payload.people.map((p) => [p.id, p]));
  // The block each person heads or married into: where "Lihat keluarga" goes.
  const blockOf = new Map<number, number>();
  for (const gen of gens)
    for (const b of gen.blocks) for (const id of [b.head, ...b.unions.map((u) => u.partner)]) if (id != null && !blockOf.has(id)) blockOf.set(id, b.head);
  const adopted = (id: number) =>
    payload.relationships.some((r) => r.type === "parent_child" && r.person_b === id && (r.nonbio_kind === "adopted" || r.is_biological === false));

  const pick = onSelect
    ? (id: number) => (e: React.MouseEvent) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        onSelect(id);
      }
    : undefined;
  const goFamily = (head: number) => (e: React.MouseEvent) => {
    if (!onSelect) return;
    e.preventDefault();
    const block = document.getElementById(`k-${head}`);
    if (!block) return;
    block.scrollIntoView({ block: "start" });
    block.classList.remove("is-target");
    void block.offsetWidth; // the fade starts again on a second tap
    block.classList.add("is-target");
  };

  const row = (p: PublicPerson, second?: string) => {
    const right = second == null ? (p.is_living && words?.get(p.id)) || lifespan(p, locale) : null;
    return (
      <a
        className={`sl-row${selectedId === p.id ? " is-selected" : ""}`}
        href={`?v=daftar&p=${p.id}#orang`}
        data-row={p.id}
        aria-current={selectedId === p.id || undefined}
        onClick={pick?.(p.id)}
      >
        <GenderGlyph gender={p.gender} />
        <span className="nm">
          <b title={fullName(p)}>{fullName(p)}</b>
          {second && <small>{second}</small>}
        </span>
        {meId === p.id && <Tag>{t("kin.youTag")}</Tag>}
        {right && <small className="num">{right}</small>}
      </a>
    );
  };

  return (
    <div className="sl" data-testid="share-list" id="cari">
      {gens.map((gen) => (
        <section key={gen.n} aria-labelledby={`gen-${gen.n}`}>
          <h2 id={`gen-${gen.n}`} tabIndex={-1}>
            {gen.decade != null
              ? t("list.gen", { roman: roman(gen.n), decade: locale === "id" ? `${gen.decade}-an` : `${gen.decade}s`, n: gen.people })
              : t("list.genPlain", { roman: roman(gen.n), n: gen.people })}
          </h2>
          {gen.blocks.map((b) => {
            const head = byId.get(b.head);
            if (!head) return null;
            return (
              <div className="sl-card" id={`k-${b.head}`} key={b.head}>
                {row(head)}
                {b.unions.map((u, i) => {
                  const partner = u.partner != null ? byId.get(u.partner) : undefined;
                  const of = !partner
                    ? t("list.childrenOneParent")
                    : b.unions.length > 1
                      ? t("list.childrenOf", { name: fullName(partner) })
                      : t("list.children");
                  return (
                    <div key={u.partner ?? `solo-${i}`}>
                      {partner && row(partner)}
                      {u.children.length > 0 && (
                        <>
                          <p className="sl-of">{of}:</p>
                          <div className="sl-kids">
                            {u.children.map((c) => {
                              const kid = byId.get(c.id);
                              if (!kid) return null;
                              const nth = c.nth != null ? t("list.childN", { n: c.nth }) : undefined;
                              const second = members && adopted(c.id) ? [nth, t("list.adopted")].filter(Boolean).join(" · ") : nth;
                              const home = c.family ? blockOf.get(c.id) : undefined;
                              return (
                                <div className="sl-kid" key={c.id}>
                                  {row(kid, second)}
                                  {home != null && home !== b.head && (
                                    <a className="btn btn-text sl-go" href={`#k-${home}`} onClick={goFamily(home)}>
                                      {t("list.seeFamily")}
                                      <ArrowDown className="icon" aria-hidden />
                                    </a>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </section>
      ))}
    </div>
  );
}
