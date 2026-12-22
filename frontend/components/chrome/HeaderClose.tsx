"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import LanguageButton from "@/components/chrome/LanguageButton";
import Button from "@/components/ui/Button";
import { isAuthenticated } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";

/** The focused header's end for a signed-in reader: "Tutup" back to where they came from (the checkout). Everyone
 *  else keeps the language button. Decided after mount: the token lives in the browser. */
export default function HeaderClose({ href }: { href: string }) {
  const { t } = useI18n();
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => setSignedIn(isAuthenticated()), []);
  if (!signedIn) return <LanguageButton />;
  return (
    <Button variant="text" icon={X} href={href}>
      {t("common.close")}
    </Button>
  );
}
