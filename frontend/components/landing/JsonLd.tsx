import { CATALOG } from "@/lib/catalog-data";
import { LANDING_PATH, type LandingLocale } from "@/lib/landing-copy";
import { product } from "@/lib/prices";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { sectionProps } from "./parts";

/** schema.org data for the landing: the organisation, the site, the app with its plan prices and the FAQ, from the same
 * copy and catalog the page renders. Never an aggregateRating. */
export default function JsonLd({ locale }: { locale: LandingLocale }) {
  const { c, f } = sectionProps(locale);
  const url = LANDING_PATH[locale] === "/" ? SITE_URL : `${SITE_URL}${LANDING_PATH[locale]}`;
  const inLanguage = locale === "id" ? "id-ID" : "en";
  const offer = (name: string, code: string | null, unitCode?: "ANN" | "MON") => {
    const price = String(code ? product(CATALOG, code).price : 0);
    return {
      "@type": "Offer", name, price, priceCurrency: "IDR", url: `${url}#pricing`,
      ...(unitCode ? { priceSpecification: { "@type": "UnitPriceSpecification", price, priceCurrency: "IDR", referenceQuantity: { "@type": "QuantitativeValue", value: 1, unitCode } } } : {}),
    };
  };
  const t = c.pricing;
  const tier = (i: number) => `${t.paguyuban.name} · ${f(t.paguyuban.tiers[i].label)}`;
  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Organization", "@id": `${SITE_URL}/#organization`, name: SITE_NAME, url: SITE_URL, logo: `${SITE_URL}/icon-512.png` },
      { "@type": "WebSite", "@id": `${SITE_URL}/#website`, name: SITE_NAME, url: SITE_URL, inLanguage: ["id-ID", "en"], publisher: { "@id": `${SITE_URL}/#organization` } },
      {
        "@type": "SoftwareApplication", "@id": `${url}#app`, name: SITE_NAME, description: f(c.meta.description), url, inLanguage,
        applicationCategory: "LifestyleApplication", operatingSystem: "Web", publisher: { "@id": `${SITE_URL}/#organization` },
        offers: [
          offer(t.gratis.name, null),
          offer(`${t.keluarga.name} · ${t.keluarga.unitYear}`, "keluarga_year", "ANN"),
          offer(`${t.keluarga.name} · ${t.keluarga.unitMonth}`, "keluarga_month", "MON"),
          offer(t.warisan.name, "warisan"),
          offer(tier(0), "paguyuban_500_year", "ANN"),
          offer(tier(1), "paguyuban_2000_year", "ANN"),
          offer(tier(2), "paguyuban_plus_year", "ANN"),
        ],
      },
      { "@type": "FAQPage", "@id": `${url}#faq`, inLanguage, mainEntity: c.faq.items.map((x) => ({ "@type": "Question", name: x.q, acceptedAnswer: { "@type": "Answer", text: f(x.a) } })) },
    ],
  };
  return (
    <script
      type="application/ld+json"
      // Escape "<" so copy can never close the script tag early (01-app/02-guides/json-ld.md).
      dangerouslySetInnerHTML={{ __html: JSON.stringify(graph).replace(/</g, "\\u003c") }}
    />
  );
}
