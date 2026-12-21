import type { Metadata } from "next";
import SiteHeader from "@/components/chrome/SiteHeader";
import LoginForm, { LoginStory } from "./LoginForm";
import { safeNext } from "./next";

export const metadata: Metadata = { title: "Masuk" };

/** Dev compose only (CONTRACTS §8.4): the seeded demo account behind "Pakai akun demo". */
const DEMO = process.env.NEXT_PUBLIC_DEMO_LOGIN === "1" ? { identifier: "demo", password: "demopass123" } : null;

/** Masuk and Daftar (board Masuk): one column on a phone, the story half beside the form from 1024 px. Always light. */
export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  return (
    <div className="auth has-story" data-theme="light">
      <aside className="auth-story">
        <LoginStory />
      </aside>
      <div className="auth-form">
        <SiteHeader variant="focused" />
        <LoginForm initialMode={sp.mode === "register" ? "register" : "login"} next={safeNext(sp.next)} ended={sp.sesi === "berakhir"} demo={DEMO} />
      </div>
    </div>
  );
}
