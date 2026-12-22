"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import FactsPanel from "@/components/facts/FactsPanel";
import { ContactCard, GraveCard, RemembranceCard } from "@/components/person-detail/ProfileCards";
import Button from "@/components/ui/Button";
import GenderGlyph from "@/components/ui/GenderGlyph";
import ErrorState from "@/components/ui/states/ErrorState";
import Skeleton from "@/components/ui/states/Skeleton";
import { useI18n } from "@/lib/i18n";
import type { Kin } from "@/lib/kin-path";
import { kinAnswer, kinCallTerms, kinPathSteps, kinShown, type KinPeople } from "@/lib/kin-words";
import { fullName } from "@/lib/people";
import type { Person, PersonFact, PersonFamily, Tree } from "@/lib/types";

/** The sentence, the path and what the family says (07 Task 23.1; Profil frame 1). Null for oneself, without a person
 *  of one's own, or when the relation is not known (or not named yet: `GATES.kinAffinal`). */
export function RelationCard({ treeId, tree, person, kin, people }: { treeId: number; tree: Tree; person: Person; kin: Kin | null; people: KinPeople }) {
  const { t, locale } = useI18n();
  if (!kin || kin.type === "self" || kin.type === "none" || !kinShown(kin, { people })) return null;
  const name = fullName(person);
  const steps = kinPathSteps(kin, people, locale);
  const calls = kinCallTerms(kin, person, tree.kinship_style ?? "umum", locale, { people });
  return (
    <section className="card prof-card prof-rel">
      <h2 className="prof-card-title">{t("pp.relTitle")}</h2>
      <p className="prof-answer">{kinAnswer(kin, name, locale, { people })}</p>
      {steps.length >= 2 && (
        <p className="prof-path">
          {t("kin.youTag")}
          {steps.map((st, i) => {
            const nm = st.id != null ? people.get(st.id)?.name ?? "" : "";
            const cut = nm ? st.text.lastIndexOf(`, ${nm}`) : -1;
            return (
              <span key={i}>
                {" → "}
                {st.id == null || cut < 0 ? (
                  st.text
                ) : (
                  <>
                    {st.text.slice(0, cut + 2)}
                    <Link href={`/trees/${treeId}/person/${st.id}`}>{nm}</Link>
                  </>
                )}
              </span>
            );
          })}
        </p>
      )}
      {calls.length > 0 && <p className="prof-path">{t("kin.called", { term: calls.join(", ") })}</p>}
    </section>
  );
}

const MAX_CHIPS = 12;

export interface OverviewTabProps {
  tree: Tree;
  person: Person;
  facts: PersonFact[];
  kin: Kin | null;
  people: KinPeople;
  /** /family/, shared with the Keluarga tab; null while it loads. */
  family: PersonFamily | null;
  familyError: unknown;
  onRetryFamily: () => void;
  isSelf: boolean;
  /** Owner and Kontributor: sources, and the notes' empty state. */
  canEdit: boolean;
  onAddNotes: () => void;
  onChanged: () => void;
  onFacts: () => void;
  onSeeFamily: () => void;
}

/** Ringkasan (07 Task 23; Profil frames 1 and 5): one column of static cards; a card without content that the viewer
 *  cannot fill is left out. */
export default function OverviewTab({
  tree, person, facts, kin, people, family, familyError, onRetryFamily, isSelf, canEdit, onAddNotes, onChanged, onFacts, onSeeFamily,
}: OverviewTabProps) {
  const { t } = useI18n();
  const treeId = tree.id;
  const writes = canEdit || isSelf;
  // Every recorded parent, spouse and child, in the server's order (08 Task 11).
  const close = family
    ? [...family.parents.map((p) => p.id), ...family.spouses.map((s) => s.id), ...family.children.flatMap((g) => g.items.map((c) => c.id))]
        .flatMap((id) => {
          const p = people.get(id);
          return p ? [{ id, ...p }] : [];
        })
    : [];
  return (
    <div className="prof-column">
      <RelationCard treeId={treeId} tree={tree} person={person} kin={kin} people={people} />
      {(person.notes || writes) && (
        <section className="card prof-card">
          <h2 className="prof-card-title">{t("person.notes")}</h2>
          {person.notes ? (
            <p className="prof-text prof-notes">{person.notes}</p>
          ) : (
            <>
              <p className="prof-text">{t("person.noNotes")}</p>
              <div>
                <Button size={40} icon={Plus} onClick={onAddNotes}>{t("person.addNotes")}</Button>
              </div>
            </>
          )}
        </section>
      )}
      <ContactCard treeId={treeId} person={person} isSelf={isSelf} onChanged={onChanged} />
      <GraveCard person={person} />
      <RemembranceCard person={person} />
      {(facts.length > 0 || canEdit) && (
        <FactsPanel
          treeId={treeId}
          person={person}
          facts={facts}
          canAdd={canEdit}
          attachLocked={tree.entitlements?.gallery === false}
          owner={tree.my_role === "owner"}
          onChanged={onFacts}
        />
      )}
      <section className="card prof-card">
        <h2 className="prof-card-title">{t("person.family")}</h2>
        {!family ? (
          familyError ? (
            <ErrorState level="section" error={familyError} title={t("family.loadError")} onRetry={onRetryFamily} />
          ) : (
            <div className="prof-chips" aria-busy="true">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} width={120} height={40} radius="lg" />
              ))}
            </div>
          )
        ) : close.length === 0 ? (
          <p className="prof-text">{t("pp.familyEmpty")}</p>
        ) : (
          <div className="prof-chips">
            {close.slice(0, MAX_CHIPS).map((p) => (
              <Link key={p.id} href={`/trees/${treeId}/person/${p.id}`} className="chip-hit" title={p.name}>
                <span className="chip">
                  <GenderGlyph gender={p.gender} size={16} />
                  {p.name}
                </span>
              </Link>
            ))}
            <Button variant="text" size={40} onClick={onSeeFamily}>{t("person.seeAll")}</Button>
          </div>
        )}
      </section>
    </div>
  );
}
