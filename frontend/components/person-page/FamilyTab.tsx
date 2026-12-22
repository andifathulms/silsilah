"use client";

import { useId, useMemo } from "react";
import Link from "next/link";
import { ArrowDown, ArrowLeftRight, ArrowUp, ChevronDown, Heart, type LucideIcon } from "lucide-react";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import GenderGlyph from "@/components/ui/GenderGlyph";
import PersonRow from "@/components/ui/PersonRow";
import Tag from "@/components/ui/Tag";
import EmptyState from "@/components/ui/states/EmptyState";
import ErrorState from "@/components/ui/states/ErrorState";
import Skeleton, { SkeletonScreen } from "@/components/ui/states/Skeleton";
import { familyTab, type TabChip, type TabRow } from "@/lib/family-tab";
import { useI18n } from "@/lib/i18n";
import { fullName } from "@/lib/people";
import type { Person, PersonFamily, Relationship, Tree } from "@/lib/types";

export interface FamilyTabProps {
  tree: Tree;
  person: Person;
  people: Person[];
  relationships: Relationship[];
  /** GET /people/{id}/family/; null while it loads. */
  family: PersonFamily | null;
  error: unknown;
  onRetry: () => void;
  /** Phase 07's card "Hubungan dengan Anda". */
  relation: React.ReactNode;
  /** Phase 07's CompareCard. */
  compare: React.ReactNode;
}

type AddKind = "parent" | "spouse" | "child" | "sibling";

/** Keluarga (spec-pages §1.2; board Profil, frame 2): parents, one card per marriage with its children, siblings,
 *  grandparents, grandchildren and the in-laws folded away. The words come from lib/family-tab.ts; this only draws them. */
export default function FamilyTab({ tree, person, people, relationships, family, error, onRetry, relation, compare }: FamilyTabProps) {
  const { t, locale } = useI18n();
  const writes = tree.my_write_mode != null;
  const m = useMemo(
    () => (family ? familyTab({ person, people, relationships, family, editor: writes, nameOf: fullName, t, locale }) : null),
    [person, people, relationships, family, writes, t, locale]
  );
  const add = (kind: AddKind, icon: LucideIcon, label: string, reason?: string | null) => (
    <Button
      variant="text"
      icon={icon}
      href={reason ? undefined : `/trees/${tree.id}?p=${person.id}&tambah=${kind}`}
      disabled={!!reason}
      reason={reason ?? undefined}
    >
      {label}
    </Button>
  );

  let body: React.ReactNode;
  if (!m) {
    body = error ? (
      <ErrorState level="section" error={error} title={t("family.loadError")} onRetry={onRetry} />
    ) : (
      <SkeletonScreen>
        <div className="fam-skel">
          {[0, 1].map((i) => (
            <div key={i} className="fam-section">
              <Skeleton width={120} height={26} />
              {[0, 1, 2].map((j) => (
                <Skeleton key={j} height={56} />
              ))}
            </div>
          ))}
        </div>
      </SkeletonScreen>
    );
  } else {
    const nobody =
      !m.parents.length && !m.marriages.length && !m.otherChildren.length && !m.siblings.length && !m.grandparents.length &&
      !m.grandchildren.length && !m.inLaws.length;
    if (nobody && !writes) {
      body = <EmptyState align="start" title={t("family.none")} body="" />;
    } else {
      const childOnly = !m.marriages.length && m.otherChildren.length === 1;
      const spouseTitle = childOnly ? t("family.childrenTitle") : m.marriages.length >= 2 ? t("family.spousesOrdered") : t("family.spousesTitle");
      body = (
        <>
          {(m.parents.length > 0 || m.missingParents.length > 0 || writes) && (
            <Section title={t("family.parentsTitle")}>
              <Rows rows={m.parents} treeId={tree.id} />
              {m.missingParents.map((line) => (
                <p key={line} className="fam-missing">{line}</p>
              ))}
              {writes && <div className="fam-adds">{add("parent", ArrowUp, t("family.addParent"), m.parentsFull)}</div>}
            </Section>
          )}
          {(m.marriages.length > 0 || m.otherChildren.length > 0 || writes) && (
            <Section title={spouseTitle}>
              {m.marriages.map((mar) => {
                const name = fullName(mar.person);
                return (
                  <Card
                    key={mar.person.id}
                    as="section"
                    className="fam-marriage"
                    aria-label={mar.order != null ? `${mar.order} · ${mar.label}: ${name}` : `${mar.label}: ${name}`}
                  >
                    <p className="fam-marriage-head">
                      {mar.order != null && <span className="fam-order" aria-hidden>{mar.order}</span>}
                      <span>{mar.label}</span>
                    </p>
                    <Rows rows={[{ person: mar.person, meta: mar.meta, label: "" }]} treeId={tree.id} />
                    {mar.line && <p className="fam-line">{mar.line}</p>}
                    <p className="fam-label">{mar.childrenLabel}</p>
                    {mar.children.length > 0 && <Chips chips={mar.children} treeId={tree.id} />}
                  </Card>
                );
              })}
              {m.otherChildren.map((g) => (
                <div key={g.label} className="fam-block">
                  {!childOnly && (
                    <p className="fam-label">
                      {g.label}
                      {g.note && <span className="fam-note"> · {g.note}</span>}
                    </p>
                  )}
                  <Chips chips={g.children} treeId={tree.id} />
                </div>
              ))}
              {writes && (
                <div className="fam-adds">
                  {add("spouse", Heart, t("family.addSpouse"))}
                  {add("child", ArrowDown, t("family.addChild"))}
                </div>
              )}
            </Section>
          )}
          {(m.siblings.length > 0 || writes) && (
            <Section title={t("family.siblingsTitle")}>
              <Rows rows={m.siblings} treeId={tree.id} />
              {writes && <div className="fam-adds">{add("sibling", ArrowLeftRight, t("family.addSibling"))}</div>}
            </Section>
          )}
          {m.grandparents.length > 0 && (
            <Section title={t("family.grandparentsTitle")}>
              <Rows rows={m.grandparents} treeId={tree.id} />
            </Section>
          )}
          {m.grandchildren.length > 0 && (
            <Section title={t("family.grandchildrenTitle", { n: m.grandchildren.length })}>
              <Chips chips={m.grandchildren} treeId={tree.id} />
            </Section>
          )}
          {m.inLaws.length > 0 && (
            <details className="card fam-inlaws">
              <summary>
                <span>{t("family.inLawsTitle", { n: m.inLaws.length })}</span>
                <ChevronDown size={20} aria-hidden className="fam-chevron" />
              </summary>
              <Rows rows={m.inLaws} treeId={tree.id} />
            </details>
          )}
        </>
      );
    }
  }

  return (
    <div className="fam-tab">
      {relation}
      {body}
      {compare}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const id = useId();
  return (
    <section className="fam-section" aria-labelledby={id}>
      <h2 id={id} className="fam-h2">{title}</h2>
      {children}
    </section>
  );
}

/** 56 px rows that open the person's page; the relation word on the right. */
function Rows({ rows, treeId }: { rows: TabRow[]; treeId: number }) {
  if (!rows.length) return null;
  return (
    <div className="fam-rows">
      {rows.map((r) => (
        <PersonRow
          key={r.person.id}
          person={r.person}
          href={`/trees/${treeId}/person/${r.person.id}`}
          meta={r.meta || undefined}
          trailing={r.label ? <span className={`fam-rel${r.label.length > 18 ? " is-long" : ""}`}>{r.label}</span> : undefined}
        />
      ))}
    </div>
  );
}

/** Children and grandchildren as chips: glyph, name, year, tags. */
function Chips({ chips, treeId }: { chips: TabChip[]; treeId: number }) {
  return (
    <div className="fam-chips">
      {chips.map((c) => (
        <Link key={c.person.id} href={`/trees/${treeId}/person/${c.person.id}`} className="chip-hit" title={fullName(c.person)}>
          <span className="chip fam-chip">
            <GenderGlyph gender={c.person.gender} size={16} />
            <span className="fam-chip-name">{fullName(c.person)}</span>
            {c.year && <span className="fam-chip-year">{c.year}</span>}
            {c.tags.map((tag) => (
              <Tag key={tag}>{tag}</Tag>
            ))}
          </span>
        </Link>
      ))}
    </div>
  );
}
