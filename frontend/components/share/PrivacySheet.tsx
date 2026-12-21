"use client";

import { useI18n } from "@/lib/i18n";
import ShareModal, { useWide } from "./ShareModal";
import { useShare } from "./ShareState";

/** "Yang terlihat di tautan ini" (05 Task 19; board Share-phone frame 8): what a public link shows, keeps private and
 *  never shows, in plain words. Opened by the cover's and the profile's "Selengkapnya". */
export default function PrivacySheet() {
  const { t } = useI18n();
  const { close } = useShare();
  const wide = useWide();
  const lead = (text: string) => {
    const at = text.indexOf(":");
    return at < 0 ? text : (<><b>{text.slice(0, at)}</b>{text.slice(at)}</>);
  };
  const ok = (
    <button type="button" className={`btn${wide ? "" : " btn-block"}`} onClick={close}>{t("privacy.ok")}</button>
  );
  return (
    <ShareModal title={t("privacy.title")} onClose={close} width={440} detent="half" footer={wide ? ok : undefined} testId="privacy-sheet">
      <ul className="privacy-text">
        <li>{lead(t("privacy.visible"))}</li>
        <li>{lead(t("privacy.hidden"))}</li>
        <li>{lead(t("privacy.never"))}</li>
        <li>{t("privacy.revoke")}</li>
      </ul>
      {!wide && ok}
    </ShareModal>
  );
}
