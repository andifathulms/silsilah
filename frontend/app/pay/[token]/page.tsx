import type { Metadata } from "next";
import { getPatungan } from "@/lib/pay-server";
import { payPreview } from "@/lib/pay-words";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import PayView from "./PayView";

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

/** Public patungan page: relatives chip in without needing an account. Its look is phase 07's. */
export default async function PatunganPage({ params }: Props) {
  const { token } = await params;
  return <PayView token={token} />;
}
