"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { byName } from "@/lib/people";
import type { Person } from "@/lib/types";
import { useI18n } from "@/lib/i18n";
import { kinSentence, regionalTerm, type KinshipStyle } from "@/lib/kinship";
import { GitCompareArrows } from "lucide-react";

interface Props {
  treeId: number;
  person: Person;
  /** The tree's regional kinship terms ("jawa" → Eyang, Pakde…). */
  kinshipStyle?: KinshipStyle;
}

/** "How is X related to me?" — pick another person, get a kinship label. */
export default function RelationshipCalculator({ treeId, person, kinshipStyle }: Props) {
  const { t, locale } = useI18n();
  const [people, setPeople] = useState<Person[]>([]);
  const [otherId, setOtherId] = useState<number | "">("");
  const [result, setResult] = useState<string | null>(null);
  const [term, setTerm] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.getGraph(treeId).then((graph) => setPeople(byName(graph.people))).catch(() => setPeople([]));
  }, [treeId]);

  async function compute(id: number) {
    setBusy(true);
    setResult(null);
    setTerm(null);
    try {
      const res = await api.getRelationship(treeId, person.id, id);
      const struct = { kind: res.kind, up: res.up, down: res.down, gender: res.gender };
      setResult(kinSentence(locale, t, res.other_name, person.name, struct));
      setTerm(regionalTerm(kinshipStyle, struct));
    } catch {
      setResult(t("relcalc.error"));
    } finally {
      setBusy(false);
    }
  }

  const options = people
    .filter((p) => p.id !== person.id)
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div>
      <p className="muted text-sm mt-0">
        {t("relcalc.desc", { name: person.name })}
      </p>
      <select
        value={otherId}
        onChange={(e) => {
          const id = e.target.value ? Number(e.target.value) : "";
          setOtherId(id);
          if (id) compute(id as number);
        }}
      >
        <option value="">{t("relcalc.choose")}</option>
        {options.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>
      {busy && <p className="muted text-sm form-gap">{t("relcalc.working")}</p>}
      {result && !busy && (
        <div className="rel-result animate-in">
          <span className="rel-result-icon"><GitCompareArrows size={18} /></span>
          <span>
            {result}
            {term && (
              <span className="rel-term">
                {t("kin.calledAs", { term })}
                <span className="muted text-xs"> · {t(`kin.style.${kinshipStyle}`)}</span>
              </span>
            )}
          </span>
        </div>
      )}
    </div>
  );
}
