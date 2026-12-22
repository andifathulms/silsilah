"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import LanguageChoice from "@/components/chrome/LanguageChoice";
import SiteHeader from "@/components/chrome/SiteHeader";
import ThemeChoice from "@/components/chrome/ThemeChoice";
import { useMe, useSignOut } from "@/components/chrome/useMe";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { useFeedback } from "@/components/ui/Feedback";
import Field, { Input } from "@/components/ui/Field";
import PageHeader from "@/components/ui/PageHeader";
import ErrorState from "@/components/ui/states/ErrorState";
import Skeleton, { SkeletonScreen } from "@/components/ui/states/Skeleton";
import { api } from "@/lib/api";
import { isAuthenticated } from "@/lib/auth";
import { fieldErrors, humanizeError } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";
import type { User } from "@/lib/types";

/** Akun saya (07 Task 11, spec-pages §1.15): one's own name, how one signs in, language and theme, sign out. */
export default function AccountPage() {
  const router = useRouter();
  const { t } = useI18n();
  const { me, loading, error, refresh } = useMe();

  useEffect(() => {
    if (!isAuthenticated()) router.replace("/login?next=/akun");
  }, [router]);

  let body: React.ReactNode;
  if (me) body = <AccountCards me={me} refresh={refresh} />;
  else if (error && !loading) body = <ErrorState level="page" error={error} onRetry={() => void refresh()} />;
  else
    body = (
      <SkeletonScreen>
        <div className="akun-cards">
          {[0, 1].map((i) => (
            <div key={i} className="card akun-skeleton">
              <Skeleton width={160} height={26} />
              <Skeleton height={48} />
              <Skeleton width="70%" height={16} />
            </div>
          ))}
        </div>
      </SkeletonScreen>
    );

  return (
    <>
      <SiteHeader variant="app" back={{ label: t("nav.myTrees"), href: "/trees" }} />
      <main className="page-narrow app-page akun">
        <PageHeader title={t("account.title")} />
        {body}
      </main>
    </>
  );
}

function AccountCards({ me, refresh }: { me: User; refresh: () => Promise<void> }) {
  const { t } = useI18n();
  const { toast } = useFeedback();
  const signOut = useSignOut();
  const [first, setFirst] = useState(me.first_name ?? "");
  const [last, setLast] = useState(me.last_name ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const changed = first.trim() !== (me.first_name ?? "") || last.trim() !== (me.last_name ?? "");

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!changed || busy) return;
    if (!first.trim()) {
      setErrors({ first_name: t("error.field.required") });
      return;
    }
    setBusy(true);
    setErrors({});
    try {
      await api.updateMe({ first_name: first.trim(), last_name: last.trim() });
      await refresh();
      toast({ tone: "success", message: t("account.saved") });
    } catch (err) {
      const fields = fieldErrors(err, t);
      if (Object.keys(fields).length) setErrors(fields);
      else toast({ tone: "error", message: humanizeError(err, t) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="akun-cards">
      <Card as="section" aria-labelledby="akun-name">
        <form className="akun-card" onSubmit={save} noValidate>
          <h2 id="akun-name">{t("account.name")}</h2>
          <Field label={t("account.first")} help={t("account.nameHelp")} error={errors.first_name}>
            <Input value={first} autoComplete="given-name" maxLength={150} onChange={(e) => setFirst(e.target.value)} />
          </Field>
          <Field label={t("account.last")} error={errors.last_name}>
            <Input value={last} autoComplete="family-name" maxLength={150} onChange={(e) => setLast(e.target.value)} />
          </Field>
          <div>
            <Button type="submit" variant="filled" disabled={!changed} keepFocus loading={busy}>{t("common.save")}</Button>
          </div>
        </form>
      </Card>

      <Card as="section" aria-labelledby="akun-in" className="akun-card">
        <h2 id="akun-in">{t("account.signIn")}</h2>
        <dl className="akun-facts">
          <div><dt>{t("account.email")}</dt><dd>{me.email}</dd></div>
          <div><dt>{t("account.username")}</dt><dd>{me.username}</dd></div>
          <div><dt>{t("account.google")}</dt><dd>{t(me.google_linked ? "account.googleOn" : "account.googleOff")}</dd></div>
        </dl>
        <div>
          <Button variant="text" href={`/login/lupa${me.email ? `?email=${encodeURIComponent(me.email)}` : ""}`}>{t("account.reset")}</Button>
        </div>
      </Card>

      <Card as="section" aria-labelledby="akun-prefs" className="akun-card">
        <h2 id="akun-prefs">{t("account.prefs")}</h2>
        <LanguageChoice variant="segmented" />
        <ThemeChoice />
      </Card>

      <Card as="section" aria-labelledby="akun-out" className="akun-card">
        <h2 id="akun-out">{t("account.out")}</h2>
        <div>
          <Button variant="danger" icon={LogOut} onClick={signOut}>{t("account.out")}</Button>
        </div>
      </Card>
    </div>
  );
}
