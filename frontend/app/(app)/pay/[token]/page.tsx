import type { Metadata } from "next";
import SiteHeader from "@/components/chrome/SiteHeader";
import { getPatungan } from "@/lib/pay-server";
import { payPreview } from "@/lib/pay-words";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import PatunganBody from "./PatunganBody";

type Props = { params: Promise<{ token: string }> };

/** The WhatsApp preview of a patungan link (spec-share §3.4): always Indonesian; the page stays noindex. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { token } = await params;
  const { title, description } = payPreview(await getPatungan(token));
  return {
    title: { absolute: title },
    description,
    robots: { index: false, follow: false },
    openGraph: { type: "website", url: `${SITE_URL}/pay/${token}`, siteName: SITE_NAME, title, description, locale: "id_ID" },
    twitter: { card: "summary_large_image", title, description },
  };
}

/** The patungan page (07 Task 19, Paket frame 6): relatives chip in without an account. The patungan is fetched here,
 *  so its name, progress, benefits and contributors are in the first HTML; only the form needs the browser. Always
 *  light. No link to the tree: a share link is the owner's to send. */
export default async function PatunganPage({ params }: Props) {
  const { token } = await params;
  const p = await getPatungan(token);
  return (
    <div className="pay-shell" data-theme="light">
      <SiteHeader variant="focused" />
      <PatunganBody token={token} p={p} />
    </div>
  );
}
