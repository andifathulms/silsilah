import type { Metadata } from "next";
import SiteHeader from "@/components/chrome/SiteHeader";
import { getPayment } from "@/lib/pay-server";
import CheckoutView from "./CheckoutView";

type Props = { params: Promise<{ orderId: string }> };

/** "Pembayaran SIL-8F2KQ7"; never indexed (next.config.js). */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { orderId } = await params;
  return { title: `Pembayaran ${orderId}`, robots: { index: false, follow: false } };
}

/** Where a checkout lands (07 Task 20, Paket frame 7). The first status comes from the server, so the page opens with
 *  its details; CheckoutView polls from there. Always light; a signed-in reader gets "Tutup" back to where they came
 *  from. */
export default async function CheckoutPage({ params }: Props) {
  const { orderId } = await params;
  const payment = await getPayment(orderId);
  return (
    <div className="pay-shell" data-theme="light">
      <SiteHeader variant="focused" close={payment ? { href: payment.return_path } : undefined} />
      <CheckoutView orderId={orderId} initial={payment} />
    </div>
  );
}
