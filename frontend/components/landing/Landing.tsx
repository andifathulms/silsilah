import Link from "next/link";
import {
  ArrowRight,
  Camera,
  Check,
  FileDown,
  HeartHandshake,
  History,
  Lock,
  Network,
  Users,
} from "lucide-react";
import Logo from "@/components/Logo";
import ThemeToggle from "@/components/ThemeToggle";
import { LANDING, LANDING_PATH, type LandingLocale } from "@/lib/landing-copy";
import { NavAuth, StartLink } from "./AuthLinks";
import JsonLd from "./JsonLd";
import KinDemo from "./KinDemo";
import LangSwitch from "./LangSwitch";
import Pricing from "./Pricing";
import "./landing.css";

/** The public landing page. A server component: all copy is in the HTML
 * for crawlers; only the demo, pricing switch, auth-aware links and the
 * language switch hydrate on the client. */
export default function Landing({ locale }: { locale: LandingLocale }) {
  const c = LANDING[locale];

  return (
    <div className="lp" lang={locale}>
      <JsonLd locale={locale} />
      <header className="lp-nav">
        <div className="lp-wrap lp-nav-inner">
          <Link href={LANDING_PATH[locale]} className="brand" aria-label="Silsilah">
            <Logo size={24} /> Silsilah
          </Link>
          <nav className="lp-links" aria-label={c.nav.main}>
            <a href="#how">{c.nav.how}</a>
            <a href="#features">{c.nav.features}</a>
            <a href="#privacy">{c.nav.privacy}</a>
            <a href="#pricing">{c.nav.pricing}</a>
            <a href="#faq">{c.nav.faq}</a>
            <Link href="/blog" hrefLang="id">{c.nav.blog}</Link>
          </nav>
          <div className="lp-nav-actions">
            <span className="hide-sm"><LangSwitch current={locale} /></span>
            <ThemeToggle />
            <NavAuth login={c.nav.login} start={c.nav.start} open={c.nav.open} />
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="lp-hero" id="demo">
          <div className="lp-wrap lp-hero-grid">
            <div className="lp-hero-copy">
              <span className="eyebrow">{c.hero.eyebrow}</span>
              <h1 className="lp-h1">
                {c.hero.title} <em>{c.hero.titleEm}</em>
              </h1>
              <p className="lp-lede">{c.hero.sub}</p>
              <div className="lp-ctas">
                <StartLink className="btn primary lg">
                  {c.hero.cta} <ArrowRight size={18} aria-hidden="true" />
                </StartLink>
                <a href="#how" className="btn lg">{c.hero.cta2}</a>
              </div>
              <ul className="lp-trust">
                {c.hero.trust.map((t) => (
                  <li key={t}><Check size={15} aria-hidden="true" /> {t}</li>
                ))}
              </ul>
              <span className="lp-mobile-lang"><LangSwitch current={locale} /></span>
            </div>
            <KinDemo c={c.demo} />
          </div>
        </section>

        <div className="lp-strip">
          <div className="lp-wrap lp-strip-inner">
            <span className="lp-strip-lead">{c.strip.lead}</span>
            {c.strip.items.map((s) => <span key={s} className="lp-strip-item">{s}</span>)}
          </div>
        </div>

        {/* The problem */}
        <section className="lp-section" aria-labelledby="lp-problem">
          <div className="lp-wrap">
            <div className="lp-sec-head">
              <span className="eyebrow">{c.problem.eyebrow}</span>
              <h2 id="lp-problem" className="lp-h2">{c.problem.title}</h2>
            </div>
            <div className="lp-problem">
              {c.problem.items.map((p) => (
                <div key={p.where}>
                  <h3>{p.where}</h3>
                  <p>{p.d}</p>
                  <span className="lp-risk">{p.risk}</span>
                </div>
              ))}
            </div>
            <p className="lp-resolve"><Logo size={28} /> {c.problem.resolve}</p>
          </div>
        </section>

        {/* Kinship terms */}
        <section className="lp-section lp-kin" aria-labelledby="lp-kin">
          <div className="lp-wrap lp-kin-grid">
            <div className="lp-kin-copy">
              <span className="eyebrow">{c.kin.eyebrow}</span>
              <h2 id="lp-kin" className="lp-h2">{c.kin.title}</h2>
              <p className="lp-lede">{c.kin.sub}</p>
              <div><a href="#demo" className="btn">{c.kin.cta} <ArrowRight size={16} aria-hidden="true" /></a></div>
            </div>
            <dl className="lp-terms">
              {c.kin.terms.map((t) => (
                <div key={t.term + (t.a ?? t.label)} className="lp-term">
                  <dt className="lp-term-pair">
                    {t.label ?? <><b>{t.a}</b> {c.kin.to} <b>{t.b}</b></>}
                  </dt>
                  <dd className="lp-term-word" lang="id">{t.term}</dd>
                  <dd className="lp-term-why">{t.why}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* Features */}
        <section className="lp-section" id="features" aria-labelledby="lp-features">
          <div className="lp-wrap">
            <div className="lp-sec-head">
              <span className="eyebrow">{c.features.eyebrow}</span>
              <h2 id="lp-features" className="lp-h2">{c.features.title}</h2>
            </div>
            <div className="lp-feats">
              <article className="lp-feat big">
                <div className="lp-feat-body">
                  <span className="lp-feat-icon"><Users size={20} aria-hidden="true" /></span>
                  <h3>{c.features.invite.t}</h3>
                  <p>{c.features.invite.d}</p>
                </div>
                <div className="lp-chat" aria-hidden="true" lang="id">
                  <div className="lp-msg me">
                    {c.chat.me}
                    <div className="lp-msg-card"><b>{c.chat.card}</b><span>{c.chat.cardMeta}</span></div>
                    <div className="lp-msg-time num">19.42</div>
                  </div>
                  <div className="lp-msg">
                    <div className="lp-msg-who">{c.chat.who}</div>
                    {c.chat.reply}
                    <div className="lp-msg-time num">19.47</div>
                  </div>
                </div>
              </article>
              <article className="lp-feat tall">
                <span className="lp-feat-icon"><Network size={20} aria-hidden="true" /></span>
                <h3>{c.features.tree.t}</h3>
                <p>{c.features.tree.d}</p>
                <span className="lp-stat num">{c.features.tree.stat}</span>
                <span className="lp-stat-label">{c.features.tree.statLabel}</span>
              </article>
              <Feature icon={<Camera size={20} aria-hidden="true" />} f={c.features.stories} />
              <Feature icon={<History size={20} aria-hidden="true" />} f={c.features.history} />
              <Feature icon={<FileDown size={20} aria-hidden="true" />} f={c.features.gedcom} />
            </div>
          </div>
        </section>

        {/* Privacy */}
        <section className="lp-section lp-priv" id="privacy" aria-labelledby="lp-privacy">
          <div className="lp-wrap lp-priv-grid">
            <div className="lp-priv-copy">
              <span className="eyebrow">{c.privacy.eyebrow}</span>
              <h2 id="lp-privacy" className="lp-h2">{c.privacy.title}</h2>
              <p className="lp-lede">{c.privacy.sub}</p>
              <ul className="lp-priv-points">
                {c.privacy.points.map((p) => (
                  <li key={p.b}><Lock size={16} aria-hidden="true" /><span><b>{p.b}</b> {p.t}</span></li>
                ))}
              </ul>
            </div>
            <div className="lp-views" role="img" aria-label={c.privacy.compare}>
              <div className="lp-vcard">
                <span className="lp-vrole">{c.privacy.editor}</span>
                <div className="lp-vphoto">N</div>
                <dl>
                  <dt>{c.privacy.name}</dt><dd>Nadia Putri</dd>
                  <dt>{c.privacy.born}</dt><dd className="num">{c.privacy.sampleBorn}</dd>
                  <dt>{c.privacy.notes}</dt><dd>{c.privacy.sampleNotes}</dd>
                </dl>
              </div>
              <div className="lp-vcard">
                <span className="lp-vrole">{c.privacy.viewer}</span>
                <div className="lp-vphoto hidden">{c.privacy.photoHidden}</div>
                <dl>
                  <dt>{c.privacy.name}</dt><dd>Nadia Putri</dd>
                  <dt>{c.privacy.born}</dt><dd className="x">{c.privacy.hidden}</dd>
                  <dt>{c.privacy.notes}</dt><dd className="x">{c.privacy.hidden}</dd>
                </dl>
              </div>
            </div>
          </div>
        </section>

        {/* How it works: a real sequence, so it's numbered */}
        <section className="lp-section" id="how" aria-labelledby="lp-how">
          <div className="lp-wrap">
            <div className="lp-sec-head">
              <span className="eyebrow">{c.how.eyebrow}</span>
              <h2 id="lp-how" className="lp-h2">{c.how.title}</h2>
            </div>
            <ol className="lp-steps">
              {c.how.steps.map((s) => (
                <li key={s.t}>
                  <span className="lp-step-time">{s.time}</span>
                  <h3>{s.t}</h3>
                  <p>{s.d}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Print */}
        <section className="lp-section lp-tight" id="print" aria-labelledby="lp-print">
          <div className="lp-wrap lp-print-grid">
            <PosterMock p={c.print.poster} />
            <div className="lp-print-copy">
              <span className="eyebrow">{c.print.eyebrow}</span>
              <h2 id="lp-print" className="lp-h2">{c.print.title}</h2>
              <p className="lp-lede">{c.print.sub}</p>
              <ul className="lp-price-list">
                {c.print.items.map(([label, value]) => (
                  <li key={label}><span>{label}</span><span className="num">{value}</span></li>
                ))}
              </ul>
              <div><StartLink className="btn primary">{c.print.cta} <ArrowRight size={16} aria-hidden="true" /></StartLink></div>
            </div>
          </div>
        </section>

        {/* Testimonials: rendered only once real quotes exist in the copy */}
        {c.voices.items.length > 0 && (
          <section className="lp-section lp-tight" aria-labelledby="lp-voices">
            <div className="lp-wrap">
              <div className="lp-sec-head">
                <span className="eyebrow">{c.voices.eyebrow}</span>
                <h2 id="lp-voices" className="lp-h2">{c.voices.title}</h2>
              </div>
              <div className="lp-voices">
                {c.voices.items.map((v) => (
                  <figure key={v.name} className="lp-voice">
                    <blockquote>{v.q}</blockquote>
                    <figcaption><b>{v.name}</b>{v.meta}</figcaption>
                  </figure>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Pricing */}
        <section className="lp-section lp-tight" id="pricing" aria-labelledby="lp-pricing">
          <div className="lp-wrap">
            <div className="lp-sec-head">
              <span className="eyebrow">{c.pricing.eyebrow}</span>
              <h2 id="lp-pricing" className="lp-h2">{c.pricing.title}</h2>
              <p className="lp-lede">{c.pricing.sub}</p>
            </div>
            <Pricing c={c.pricing} />
            <p className="lp-always">
              <Lock size={16} aria-hidden="true" />
              <span><b>{c.pricing.alwaysLead}</b> {c.pricing.always}</span>
            </p>
            <div className="lp-pag">
              <span className="lp-pag-icon"><HeartHandshake size={22} aria-hidden="true" /></span>
              <div>
                <h3>{c.pricing.pag.t}</h3>
                <p>{c.pricing.pag.d}</p>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="lp-section lp-tight" id="faq" aria-labelledby="lp-faq">
          <div className="lp-wrap lp-faq-grid">
            <div className="lp-sec-head lp-faq-head">
              <span className="eyebrow">{c.faq.eyebrow}</span>
              <h2 id="lp-faq" className="lp-h2">{c.faq.title}</h2>
            </div>
            <div className="lp-faq">
              {c.faq.items.map((f, i) => (
                <details key={f.q} open={i === 0}>
                  <summary><h3>{f.q}</h3></summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="lp-final" aria-labelledby="lp-final">
          <div className="lp-wrap lp-final-inner">
            <span className="eyebrow">{c.final.eyebrow}</span>
            <h2 id="lp-final" className="lp-h2">{c.final.title} <em>{c.final.titleEm}</em></h2>
            <p>{c.final.sub}</p>
            <StartLink className="btn lp-btn-light lg">{c.final.cta} <ArrowRight size={18} aria-hidden="true" /></StartLink>
          </div>
        </section>
      </main>

      <footer className="lp-footer">
        <div className="lp-wrap lp-footer-grid">
          <div className="lp-footer-about">
            <span className="brand"><Logo size={22} /> Silsilah</span>
            <p>{c.footer.about}</p>
          </div>
          <nav aria-label={c.footer.product}>
            <h2>{c.footer.product}</h2>
            <ul>
              <li><a href="#features">{c.footer.features}</a></li>
              <li><a href="#pricing">{c.footer.pricing}</a></li>
              <li><a href="#print">{c.footer.print}</a></li>
              <li><a href="#pricing">{c.footer.paguyuban}</a></li>
            </ul>
          </nav>
          <nav aria-label={c.footer.help}>
            <h2>{c.footer.help}</h2>
            <ul>
              <li><a href="#faq">{c.footer.faq}</a></li>
              <li><Link href="/blog" hrefLang="id">{c.footer.blog}</Link></li>
              <li><Link href="/login">{c.footer.login}</Link></li>
              <li><Link href="/login?mode=register">{c.footer.register}</Link></li>
            </ul>
          </nav>
          <nav aria-label={c.footer.language}>
            <h2>{c.footer.language}</h2>
            <ul>
              <li><Link href={LANDING_PATH.id} hrefLang="id" lang="id">Bahasa Indonesia</Link></li>
              <li><Link href={LANDING_PATH.en} hrefLang="en" lang="en">English</Link></li>
            </ul>
          </nav>
          <div className="lp-footer-legal">
            <span>© {new Date().getFullYear()} Silsilah</span>
            <span>{c.footer.tagline}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

function Feature({ icon, f }: { icon: React.ReactNode; f: { t: string; d: string } }) {
  return (
    <article className="lp-feat">
      <span className="lp-feat-icon">{icon}</span>
      <h3>{f.t}</h3>
      <p>{f.d}</p>
    </article>
  );
}

function PosterMock({ p }: { p: { eyebrow: string; title: string; foot: string; book: string } }) {
  const gen2: [number, string][] = [[40, "f"], [100, "m"], [160, "f"]];
  const gen3: [number, string][] = [[22, "m"], [58, "f"], [100, "g"], [142, "m"], [178, "f"]];
  return (
    <div className="lp-poster-stage" aria-hidden="true">
      <div className="lp-poster">
        <span className="lp-poster-eyebrow">{p.eyebrow}</span>
        <span className="lp-poster-title">{p.title}</span>
        <svg viewBox="0 0 200 130">
          <g className="lines">
            <path d="M100 24 V42 M40 42 H160 M40 42 V58 M100 42 V58 M160 42 V58" />
            <path d="M40 70 V84 M22 84 H58 M22 84 V98 M58 84 V98 M100 70 V98 M160 70 V84 M142 84 H178 M142 84 V98 M178 84 V98" />
            <path d="M22 110 V120 M58 110 V120" />
          </g>
          <circle cx="92" cy="18" r="6" className="m" />
          <circle cx="108" cy="18" r="6" className="f" />
          {gen2.map(([x, k]) => <circle key={x} cx={x} cy="64" r="5.5" className={k} />)}
          {gen3.map(([x, k]) => <circle key={x} cx={x} cy="104" r="5" className={k} />)}
          <circle cx="22" cy="124" r="4" className="f" />
          <circle cx="58" cy="124" r="4" className="m" />
        </svg>
        <span className="lp-poster-foot">{p.foot}</span>
      </div>
      <div className="lp-book">
        <span>{p.book}</span>
        <b>{p.title}</b>
      </div>
    </div>
  );
}
