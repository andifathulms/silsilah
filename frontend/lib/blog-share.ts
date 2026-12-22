import { PUBLIC_API_BASE } from "./blog.ts";
import { SITE_URL } from "./site.ts";

/** Where a blog article can be shared from: its "Bagikan" menu and the box at its end. */
export type Channel = "whatsapp" | "facebook" | "x" | "telegram" | "copy" | "native";

export const CHANNEL_NAMES: Record<Channel, string> = {
  whatsapp: "WhatsApp", facebook: "Facebook", x: "X", telegram: "Telegram", copy: "Salin tautan", native: "Bagikan…",
};

/** The channels that are a link to another site, in the order they are shown. */
export const LINK_CHANNELS = ["whatsapp", "facebook", "x", "telegram"] as const;
export type LinkChannel = (typeof LINK_CHANNELS)[number];

/** The article's address for one channel, tagged so a reader who arrives
 * through it counts as coming from a share (backend blog/stats.source_of). */
export const shareUrl = (slug: string, ch: Channel) => `${SITE_URL}/blog/${slug}?utm_source=${ch}&utm_medium=share`;

const LINKS: Record<LinkChannel, (url: string, title: string) => string> = {
  whatsapp: (url, title) => `https://wa.me/?text=${encodeURIComponent(`${title}\n${url}`)}`,
  facebook: (url) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
  x: (url, title) => `https://x.com/intent/post?text=${encodeURIComponent(title)}&url=${encodeURIComponent(url)}`,
  telegram: (url, title) => `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`,
};

/** The other site's share address for an article. */
export const shareHref = (slug: string, title: string, ch: LinkChannel) => LINKS[ch](shareUrl(slug, ch), title);

/** Counts one press of a share button (backend blog/stats.py: only daily counts per channel). */
export function recordShare(slug: string, ch: Channel): void {
  fetch(`${PUBLIC_API_BASE}/blog/${slug}/share/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ channel: ch }),
    keepalive: true,
  }).catch(() => {});
}
