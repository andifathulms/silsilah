"use client";

import Button from "@/components/ui/Button";
import PersonRow from "@/components/ui/PersonRow";
import Skeleton, { SkeletonScreen } from "@/components/ui/states/Skeleton";
import { lifespan } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import type { Person, Relatives, Tree } from "@/lib/types";

/**
 * Keluarga until phase 08 (07 Task 24.1): an honest flat list of the close family from `/relatives/`. Phase 08 puts
 * `FamilyTab` (marriages, step and in-law groups, editing) in its place. `before` and `after` are the relation card
 * and the comparison.
 */
export default function RelativesTab({
  tree,
  person,
  relatives,
  writes,
  before,
  after,
}: {
  tree: Tree;
  person: Person;
  relatives: Relatives | null;
  writes: boolean;
  before: React.ReactNode;
  after: React.ReactNode;
}) {
  const { t, locale } = useI18n();
  const groups: [string, Person[]][] = relatives
    ? [
        [t("panel.parents"), relatives.parents],
        [t("panel.spouses"), relatives.spouses],
        [t("panel.children"), relatives.children],
        [t("panel.fullSiblings"), relatives.siblings_full],
        [t("pp.halfSiblings"), relatives.siblings_half],
        [t("panel.grandparents"), relatives.grandparents],
      ]
    : [];
  const anyone = groups.some(([, list]) => list.length > 0);
  return (
    <div className="prof-column prof-family">
      {before}
      {!relatives ? (
        <SkeletonScreen>
          <Skeleton width={160} height={26} />
          <Skeleton height={56} />
          <Skeleton height={56} />
        </SkeletonScreen>
      ) : !anyone ? (
        <p className="prof-text">{t("pp.familyEmpty")}</p>
      ) : (
        groups.map(([label, list]) =>
          list.length ? (
            <section key={label} className="prof-group">
              <h2 className="prof-card-title">{label}</h2>
              <div className="prof-rows">
                {list.map((p) => (
                  <PersonRow key={p.id} person={p} href={`/trees/${tree.id}/person/${p.id}`} meta={lifespan(p, locale)} />
                ))}
              </div>
            </section>
          ) : null
        )
      )}
      {writes && (
        <div className="prof-group">
          <p className="prof-note">{t("pp.editInTree")}</p>
          <div>
            <Button href={`/trees/${tree.id}?p=${person.id}`}>{t("pp.openInTree")}</Button>
          </div>
        </div>
      )}
      {after}
    </div>
  );
}
