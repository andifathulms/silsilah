"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Camera,
  Check,
  ChevronDown,
  GitCompareArrows,
  HeartHandshake,
  Lock,
  Network,
  Printer,
  Users,
} from "lucide-react";
import { api } from "@/lib/api";
import { isAuthenticated } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { LANDING } from "@/lib/landing-copy";
import { formatIDR } from "@/lib/money";
import type { Catalog } from "@/lib/types";
import Logo from "@/components/Logo";
import LangToggle from "@/components/LangToggle";
import ThemeToggle from "@/components/ThemeToggle";

// Fallback prices if the catalog API is unreachable (kept in sync with
// backend/billing/plans.py — the API is the source of truth).
const FALLBACK = { keluarga_year: 249_000, keluarga_month: 29_000, warisan: 1_490_000, paguyuban_500_year: 2_500_000 };

const FEATURE_ICON: Record<string, React.ReactNode> = {
  tree: <Network size={20} />,
  invite: <Users size={20} />,
  privacy: <Lock size={20} />,
  stories: <Camera size={20} />,
  kin: <GitCompareArrows size={20} />,
  print: <Printer size={20} />,
};

export default function LandingPage() {
  const { locale } = useI18n();
  const c = LANDING[locale];
  const [authed, setAuthed] = useState(false);
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [cycle, setCycle] = useState<"year" | "month">("year");

  useEffect(() => {
    setAuthed(isAuthenticated());
    api.catalog().then(setCatalog).catch(() => {});
  }, []);

  const price = (code: keyof typeof FALLBACK) =>
    catalog?.products.find((p) => p.code === code)?.price ?? FALLBACK[code];
  const startHref = authed ? "/trees" : "/login?mode=register";

  return (
    <div className="lp">
      {/* Nav */}
      <header className="lp-nav">
        <div className="lp-wrap lp-nav-inner">
          <Link href="/" className="brand" aria-label="Silsilah">
            <Logo size={24} /> Silsilah
          </Link>
          <nav className="lp-links hide-sm" aria-label="Main">
            <a href="#features">{c.nav.features}</a>
            <a href="#pricing">{c.nav.pricing}</a>
            <a href="#faq">{c.nav.faq}</a>
          </nav>
          <div className="lp-nav-actions">
            <span className="hide-sm"><LangToggle /></span>
            <ThemeToggle />
            {authed ? (
              <Link href="/trees" className="btn primary">{c.nav.open}</Link>
            ) : (
              <>
                <Link href="/login" className="btn ghost hide-sm">{c.nav.login}</Link>
                <Link href="/login?mode=register" className="btn primary">{c.nav.start}</Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="lp-hero">
        <div className="lp-wrap lp-hero-grid">
          <div className="lp-hero-copy">
            <span className="eyebrow">{c.hero.eyebrow}</span>
            <h1 className="lp-h1">
              {c.hero.title1} <span className="lp-accent">{c.hero.title2}</span>
            </h1>
            <p className="lp-lede">{c.hero.sub}</p>
            <div className="lp-ctas">
              <Link href={startHref} className="btn primary lg">
                {c.hero.cta} <ArrowRight size={18} />
              </Link>
              <a href="#how" className="btn lg">{c.hero.cta2}</a>
            </div>
            <p className="lp-note"><Check size={15} /> {c.hero.note}</p>
            <span className="lp-mobile-lang"><LangToggle /></span>
          </div>
          <KinDemo />
        </div>
      </section>

      {/* Strip */}
      <section className="lp-strip">
        <div className="lp-wrap lp-strip-inner">
          <span className="muted">{c.stripLead}</span>
          {c.strip.map((s) => (
            <span key={s} className="lp-strip-item"><Check size={14} /> {s}</span>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="lp-section" id="features">
        <div className="lp-wrap">
          <h2 className="lp-h2">{c.features.title}</h2>
          <div className="lp-features">
            {c.features.items.map((f) => (
              <div key={f.k} className="lp-feature">
                <span className="lp-feature-icon">{FEATURE_ICON[f.k]}</span>
                <h3>{f.t}</h3>
                <p>{f.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works — a real sequence, so it's numbered */}
      <section className="lp-section lp-alt" id="how">
        <div className="lp-wrap">
          <h2 className="lp-h2">{c.how.title}</h2>
          <ol className="lp-steps">
            {c.how.steps.map((s, i) => (
              <li key={s.t}>
                <span className="lp-step-n num">{i + 1}</span>
                <h3>{s.t}</h3>
                <p>{s.d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Lebaran / print */}
      <section className="lp-section">
        <div className="lp-wrap lp-split">
          <div>
            <span className="eyebrow">{c.lebaran.eyebrow}</span>
            <h2 className="lp-h2">{c.lebaran.title}</h2>
            <p className="lp-lede">{c.lebaran.sub}</p>
            <ul className="lp-checks">
              {c.lebaran.items.map((i) => <li key={i}><Printer size={16} /> {i}</li>)}
            </ul>
            <Link href={startHref} className="btn primary">{c.lebaran.cta} <ArrowRight size={16} /></Link>
          </div>
          <PosterMock />
        </div>
      </section>

      {/* Paguyuban */}
      <section className="lp-section lp-pag">
        <div className="lp-wrap lp-pag-inner">
          <span className="lp-pag-icon"><HeartHandshake size={28} /></span>
          <div>
            <span className="eyebrow">{c.pag.eyebrow}</span>
            <h2 className="lp-h2">{c.pag.title}</h2>
            <p className="lp-lede">{c.pag.sub}</p>
            <div className="lp-pag-points">
              {c.pag.points.map((p) => <span key={p}><Check size={15} /> {p}</span>)}
            </div>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className="lp-section" id="pricing">
        <div className="lp-wrap">
          <div className="lp-pricing-head">
            <div>
              <h2 className="lp-h2">{c.pricing.title}</h2>
              <p className="lp-lede">{c.pricing.sub}</p>
            </div>
            <div className="segmented cycle" role="radiogroup" aria-label={c.pricing.yearly}>
              <button type="button" role="radio" aria-checked={cycle === "year"} className={cycle === "year" ? "active" : ""} onClick={() => setCycle("year")}>
                {c.pricing.yearly} <span className="save-chip">{c.pricing.save}</span>
              </button>
              <button type="button" role="radio" aria-checked={cycle === "month"} className={cycle === "month" ? "active" : ""} onClick={() => setCycle("month")}>
                {c.pricing.monthly}
              </button>
            </div>
          </div>
          <div className="lp-prices">
            <PriceCard name={c.pricing.gratis.name} tag={c.pricing.gratis.tag} price="Rp 0" per="" features={c.pricing.gratis.f} cta={c.pricing.cta} href={startHref} />
            <PriceCard
              name={c.pricing.keluarga.name}
              tag={c.pricing.keluarga.tag}
              price={formatIDR(price(cycle === "year" ? "keluarga_year" : "keluarga_month"))}
              per={cycle === "year" ? c.pricing.perYear : c.pricing.perMonth}
              features={c.pricing.keluarga.f}
              cta={c.pricing.cta}
              href={startHref}
              featured={c.pricing.popular}
            />
            <PriceCard name={c.pricing.warisan.name} tag={c.pricing.warisan.tag} price={formatIDR(price("warisan"))} per={c.pricing.once} features={c.pricing.warisan.f} cta={c.pricing.cta} href={startHref} />
            <PriceCard
              name={c.pricing.paguyuban.name}
              tag={c.pricing.paguyuban.tag}
              from={c.pricing.from}
              price={formatIDR(price("paguyuban_500_year"))}
              per={c.pricing.perYear}
              features={c.pricing.paguyuban.f}
              cta={c.pricing.cta}
              href={startHref}
            />
          </div>
          <p className="lp-always"><Lock size={15} /> {c.pricing.alwaysFree}</p>
        </div>
      </section>

      {/* FAQ */}
      <section className="lp-section lp-alt" id="faq">
        <div className="lp-wrap lp-faq-wrap">
          <h2 className="lp-h2">{c.faq.title}</h2>
          <div className="lp-faq">
            {c.faq.items.map((f, i) => (
              <details key={f.q} open={i === 0}>
                <summary>{f.q}<ChevronDown size={18} /></summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="lp-final">
        <div className="lp-wrap lp-final-inner">
          <h2 className="lp-h2">{c.final.title}</h2>
          <p className="lp-lede">{c.final.sub}</p>
          <Link href={startHref} className="btn primary lg">{c.final.cta} <ArrowRight size={18} /></Link>
        </div>
      </section>

      <footer className="lp-footer">
        <div className="lp-wrap lp-footer-inner">
          <span className="brand"><Logo size={20} /> Silsilah</span>
          <span className="muted">{c.footer.tagline} {c.footer.rights}</span>
        </div>
      </footer>
    </div>
  );
}

function PriceCard({
  name,
  tag,
  price,
  per,
  features,
  cta,
  href,
  featured,
  from,
}: {
  from?: string;
  name: string;
  tag: string;
  price: string;
  per: string;
  features: string[];
  cta: string;
  href: string;
  featured?: string;
}) {
  return (
    <div className={`lp-price ${featured ? "featured" : ""}`}>
      {featured && <span className="lp-popular">{featured}</span>}
      <h3>{name}</h3>
      <p className="muted lp-price-tag">{tag}</p>
      <div className="lp-price-amount num">
        {from && <span className="lp-price-from">{from}</span>}
        {price} <small>{per}</small>
      </div>
      <ul>
        {features.map((f) => <li key={f}><Check size={15} /> {f}</li>)}
      </ul>
      <Link href={href} className={`btn ${featured ? "primary" : ""} full`}>{cta}</Link>
    </div>
  );
}

/* ---------- Interactive kinship demo (the seed family, from Citra's view) ---------- */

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
// Couples (horizontal) and parent→child buses, in a 100×100 viewBox.
const COUPLES = ["M46 11 H54", "M41 38 H46", "M62 38 H67", "M20 65 H23"];
const BUSES: { d: string; to: string[] }[] = [
  { d: "M50 15 V25 H12 V33 M50 25 H54 V33", to: ["dewi", "ahmad"] },
  { d: "M43.5 43 V52 H12 V60 M43.5 52 H51 V60", to: ["budi", "citra"] },
  { d: "M64.5 43 V55 H89 V60 M70 55 V60", to: ["eka", "fajar"] },
  { d: "M21.5 70 V85", to: ["hana"] },
];
const PATH_TO_CITRA: Record<string, string[]> = {
  bapak: ["dewi", "ahmad", "citra"], ibu: ["dewi", "ahmad", "citra"], dewi: ["dewi", "ahmad"],
  ahmad: ["citra"], nadia: ["citra"], rina: ["eka", "fajar", "citra"], budi: ["budi", "citra"],
  gita: ["hana", "budi"], eka: ["eka", "citra"], fajar: ["fajar", "citra"], hana: ["hana", "budi"], citra: [],
};

function KinDemo() {
  const { locale } = useI18n();
  const c = LANDING[locale].demo;
  const [picked, setPicked] = useState<string>("ahmad");
  const person = PEOPLE.find((p) => p.id === picked)!;
  const lit = new Set(PATH_TO_CITRA[picked] ?? []);

  return (
    <figure className="lp-demo" aria-label={c.label}>
      <figcaption className="lp-demo-label">{c.label}</figcaption>
      <div className="lp-demo-canvas">
        <svg className="lp-demo-links" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {COUPLES.map((d) => <path key={d} d={d} className="couple" />)}
          {BUSES.map((b) => (
            <path key={b.d} d={b.d} className={b.to.some((x) => lit.has(x)) ? "on" : ""} />
          ))}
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
            <span className="lp-node-av">{p.name.split(" ").map((w) => w[0]).join("").slice(0, 2)}</span>
            <span className="lp-node-text">
              <b>{p.name}</b>
              <i className="num">{p.id === "citra" ? c.you : `${p.dec ? "† " : ""}${p.years}`}</i>
            </span>
          </button>
        ))}
      </div>
      <div className="lp-demo-answer" aria-live="polite">
        <BookOpen size={16} />
        <span>
          {picked === "citra" ? c.rel.citra : <><strong>{person.name}</strong> · {c.rel[picked]}</>}
        </span>
      </div>
    </figure>
  );
}

function PosterMock() {
  return (
    <div className="lp-poster" aria-hidden="true">
      <div className="lp-poster-sheet">
        <span className="lp-poster-eyebrow">Silsilah</span>
        <span className="lp-poster-title">Bani Rahman</span>
        <svg viewBox="0 0 200 120" className="lp-poster-tree">
          <g className="lines">
            <path d="M100 22 V42 M50 42 H150 M50 42 V58 M100 42 V58 M150 42 V58" />
            <path d="M50 70 V84 M30 84 H70 M30 84 V96 M70 84 V96 M150 70 V84 M130 84 H170 M130 84 V96 M170 84 V96" />
          </g>
          <g className="dots">
            {[[100, 16], [50, 64], [100, 64], [150, 64], [30, 102], [70, 102], [130, 102], [170, 102]].map(([x, y]) => (
              <rect key={`${x}-${y}`} x={x - 14} y={y - 6} width="28" height="12" rx="3" />
            ))}
          </g>
        </svg>
      </div>
      <div className="lp-book">
        <span>Buku Silsilah</span>
        <b>Bani Rahman</b>
      </div>
    </div>
  );
}
