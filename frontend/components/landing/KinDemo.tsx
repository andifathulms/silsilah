"use client";

import { useState } from "react";
import type { LandingCopy } from "@/lib/landing-copy";

/* The seed family, seen from Citra. Coordinates are in a 100×100 box. */
type DemoPerson = { id: string; name: string; years: string; g: "male" | "female"; x: number; y: number; dec?: boolean };
const PEOPLE: DemoPerson[] = [
  { id: "bapak", name: "Bapak Rahman", years: "1940 – 2015", g: "male", x: 38, y: 11, dec: true },
  { id: "ibu", name: "Ibu Siti", years: "1943 – 2020", g: "female", x: 62, y: 11, dec: true },
  { id: "dewi", name: "Dewi", years: "1968 –", g: "female", x: 12, y: 38 },
  { id: "nadia", name: "Nadia", years: "1967 –", g: "female", x: 33, y: 38 },
  { id: "ahmad", name: "Ahmad", years: "1965 –", g: "male", x: 54, y: 38 },
  { id: "rina", name: "Rina", years: "1972 –", g: "female", x: 75, y: 38 },
  { id: "budi", name: "Budi", years: "1992 –", g: "male", x: 12, y: 65 },
  { id: "gita", name: "Gita", years: "1993 –", g: "female", x: 31, y: 65 },
  { id: "citra", name: "Citra", years: "1994 –", g: "female", x: 51, y: 65 },
  { id: "eka", name: "Eka", years: "2005 –", g: "female", x: 70, y: 65 },
  { id: "fajar", name: "Fajar", years: "2008 –", g: "male", x: 89, y: 65 },
  { id: "hana", name: "Hana", years: "2020 –", g: "female", x: 21.5, y: 90 },
];
// Couples (horizontal) and parent→child buses.
const COUPLES = ["M46 11 H54", "M41 38 H46", "M62 38 H67", "M20 65 H23"];
const BUSES: { d: string; to: string[] }[] = [
  { d: "M50 15 V25 H12 V33 M50 25 H54 V33", to: ["dewi", "ahmad"] },
  { d: "M43.5 43 V52 H12 V60 M43.5 52 H51 V60", to: ["budi", "citra"] },
  { d: "M64.5 43 V55 H89 V60 M70 55 V60", to: ["eka", "fajar"] },
  { d: "M21.5 70 V85", to: ["hana"] },
];
// Which buses light up on the path from the picked person to Citra.
const PATH_TO_CITRA: Record<string, string[]> = {
  bapak: ["dewi", "ahmad", "citra"], ibu: ["dewi", "ahmad", "citra"], dewi: ["dewi", "ahmad"],
  ahmad: ["citra"], nadia: ["citra"], rina: ["eka", "fajar", "citra"], budi: ["budi", "citra"],
  gita: ["hana", "budi"], eka: ["eka", "citra"], fajar: ["fajar", "citra"], hana: ["hana", "budi"], citra: [],
};

export default function KinDemo({ c }: { c: LandingCopy["demo"] }) {
  const [picked, setPicked] = useState("dewi");
  const person = PEOPLE.find((p) => p.id === picked)!;
  const rel = c.rel[picked];
  const lit = new Set(PATH_TO_CITRA[picked] ?? []);

  return (
    <figure className="lp-demo" aria-label={c.label}>
      <div className="lp-demo-head">
        <span><b>{c.head}</b> · {c.tap}</span>
        <span className="lp-demo-live"><span className="lp-pulse" aria-hidden="true" />{c.live}</span>
      </div>
      <div className="lp-demo-canvas">
        <svg className="lp-demo-links" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {COUPLES.map((d) => <path key={d} d={d} className="couple" />)}
          {BUSES.map((b) => <path key={b.d} d={b.d} className={b.to.some((x) => lit.has(x)) ? "on" : ""} />)}
        </svg>
        {PEOPLE.map((p) => (
          <button
            key={p.id}
            type="button"
            className={`lp-node ${p.g} ${p.dec ? "dec" : ""} ${p.id === "citra" ? "you" : ""} ${p.id === picked ? "picked" : ""}`}
            style={{ left: `${p.x}%`, top: `${p.y}%` }}
            onClick={() => setPicked(p.id)}
            aria-pressed={p.id === picked}
          >
            <span className="lp-node-av" aria-hidden="true">{p.name.split(" ").map((w) => w[0]).join("").slice(0, 2)}</span>
            <span className="lp-node-name">{p.name}</span>
            <span className="lp-node-years num">{p.id === "citra" ? c.you : `${p.dec ? "† " : ""}${p.years}`}</span>
          </button>
        ))}
      </div>
      <div className="lp-demo-answer" aria-live="polite">
        <div className="lp-demo-term">
          {rel.term}
          {rel.alt && <span lang="id"> · {rel.alt}</span>}
        </div>
        <div className="lp-demo-gloss"><b>{person.name}</b> · {rel.gloss}</div>
      </div>
    </figure>
  );
}
