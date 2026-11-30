import { LANDING, LANDING_PATH, type LandingLocale } from "@/lib/landing-copy";
import { FALLBACK_PRICES, SITE_NAME, SITE_URL } from "@/lib/site";

/** schema.org structured data for the landing page: the organisation, the
 * site, the app with its plan prices, and the FAQ. Built from the same copy
 * and price list the page renders, so they can't drift apart. */
export default function JsonLd({ locale }: { locale: LandingLocale }) {
  const c = LANDING[locale];
  const url = `${SITE_URL}${LANDING_PATH[locale] === "/" ? "" : LANDING_PATH[locale]}`;
  const inLanguage = locale === "id" ? "id-ID" : "en";
  const offer = (name: string, price: number, extra: object = {}) => ({
    "@type": "Offer",
    name,
    price: String(price),
    priceCurrency: "IDR",
    url: `${url}#pricing`,
    ...extra,
  });
  const perYear = { priceSpecification: { "@type": "UnitPriceSpecification", referenceQuantity: { "@type": "QuantitativeValue", value: 1, unitCode: "ANN" } } };

  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${SITE_URL}/#organization`,
        name: SITE_NAME,
        url: SITE_URL,
        logo: `${SITE_URL}/icon-512.png`,
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        name: SITE_NAME,
        url: SITE_URL,
        inLanguage: ["id-ID", "en"],
        publisher: { "@id": `${SITE_URL}/#organization` },
      },
      {
        "@type": "SoftwareApplication",
        "@id": `${url}#app`,
        name: SITE_NAME,
        description: c.meta.description,
        url,
        inLanguage,
        applicationCategory: "LifestyleApplication",
        operatingSystem: "Web",
        image: `${url}/opengraph-image`,
        publisher: { "@id": `${SITE_URL}/#organization` },
        offers: [
          offer(c.pricing.gratis.name, 0),
          offer(c.pricing.keluarga.name, FALLBACK_PRICES.keluarga_year, perYear),
          offer(c.pricing.warisan.name, FALLBACK_PRICES.warisan),
          offer(c.pricing.paguyuban.name, FALLBACK_PRICES.paguyuban_500_year, perYear),
        ],
      },
      {
        "@type": "FAQPage",
        "@id": `${url}#faq`,
        inLanguage,
        mainEntity: c.faq.items.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      // Escape "<" so copy can never close the script tag early.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(graph).replace(/</g, "\\u003c") }}
    />
  );
}
