"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import PersonPicker from "@/components/ui/PersonPicker";
import SegmentedControl from "@/components/ui/SegmentedControl";
import { useI18n } from "@/lib/i18n";
import { kinPath, type KinGraph } from "@/lib/kin-path";
import { kinAnswer, kinCallTerms, kinShown, kinTerm, type KinPeople } from "@/lib/kin-words";
import { fullName } from "@/lib/people";
import type { Person, Relationship, Tree } from "@/lib/types";

type Mode = "me" | "other";

/**
 * "Bandingkan dengan orang lain" (07 Task 24.2; Profil frame 2): how this person (A) is related to the reader or to
 * someone they pick (B), from the loaded graph with `kinPath`; no request. `focusKey` changes when "Kalkulator
 * hubungan" in the ⋯ menu asks for the picker.
 */
export default function CompareCard({
  tree,
  person,
  people,
  relationships,
  graph,
  names,
  focusKey,
}: {
  tree: Tree;
  person: Person;
  people: Person[];
  relationships: Relationship[];
  graph: KinGraph | null;
  names: KinPeople;
  focusKey: number;
}) {
  const { t, locale } = useI18n();
  const me = tree.my_person != null && tree.my_person !== person.id ? tree.my_person : null;
  const [mode, setMode] = useState<Mode>(me != null ? "me" : "other");
  const [other, setOther] = useState<number | null>(null);
  const card = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!focusKey) return;
    setMode("other");
    const id = window.setTimeout(() => card.current?.querySelector<HTMLInputElement>("input")?.focus(), 60);
    return () => window.clearTimeout(id);
  }, [focusKey]);

  const choices = useMemo(() => people.filter((p) => p.id !== person.id && p.id > 0), [people, person.id]);
  const links = useMemo(() => relationships.filter((r) => r.person_a !== person.id && r.person_b !== person.id), [relationships, person.id]);
  const b = mode === "me" ? me : other;
  const kin = useMemo(() => (graph && b != null ? kinPath(graph, b, person.id) : null), [graph, b, person.id]);

  const a = fullName(person);
  let answer: React.ReactNode = null;
  if (kin && b != null) {
    const bName = names.get(b)?.name ?? "";
    const opts = { people: names };
    const shown = kinShown(kin, opts) && kin.type !== "none";
    let sentence: string;
    if (mode === "me") sentence = kinAnswer(kin, a, locale, opts);
    else if (!shown) sentence = t("pp.compareNone", { a, b: bName });
    else {
      const term = kinTerm(kin, person, locale, opts);
      sentence = term
        ? t("pp.compareAnswer", { a, b: bName, term })
        : kin.type === "blood"
          ? t("pp.compareSame", { a, b: bName, name: names.get(kin.path[kin.up])?.name ?? "…" })
          : t("pp.compareMarriage", { a, b: bName });
    }
    const path = shown && kin.path.length > 2 ? kin.path.map((id, i) => (i === 0 && mode === "me" ? t("kin.youTag") : names.get(id)?.name ?? "")).join(" → ") : "";
    const calls = shown ? kinCallTerms(kin, person, tree.kinship_style ?? "umum", locale, opts) : [];
    answer = (
      <>
        <p className="prof-answer">{sentence}</p>
        {path && <p className="prof-path">{path}</p>}
        {calls.length > 0 && <p className="prof-path">{t("kin.called", { term: calls.join(", ") })}</p>}
      </>
    );
  }

  return (
    <section ref={card} id="kalkulator" className="card prof-card">
      <h2 className="prof-card-title">{t("pp.compareTitle")}</h2>
      {me != null && (
        <SegmentedControl<Mode>
          label={t("pp.compareLabel")}
          value={mode}
          onChange={setMode}
          options={[
            { value: "me", label: t("pp.withMe") },
            { value: "other", label: t("pp.withOther") },
          ]}
        />
      )}
      {mode === "other" && (
        <PersonPicker
          label={t("pp.pickSomeone")}
          people={choices}
          relationships={links}
          anchorId={null}
          youId={me}
          value={other}
          onChange={setOther}
        />
      )}
      <div aria-live="polite" className="prof-compare">{answer}</div>
    </section>
  );
}
