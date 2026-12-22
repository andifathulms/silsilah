"use client";

import Comments from "@/components/comments/Comments";
import HeritagePanel from "@/components/heritage/HeritagePanel";
import MediaGallery from "@/components/media/MediaGallery";
import { useMe } from "@/components/chrome/useMe";
import { useI18n } from "@/lib/i18n";
import { fullName } from "@/lib/people";
import type { Person, Tree } from "@/lib/types";

/** Kenangan (07 Task 26; Profil frame 4): photos, the family's heritage and their stories, each with its own anchor,
 *  loading and error state. */
export default function MemoriesTab({ tree, person, canEdit }: { tree: Tree; person: Person; canEdit: boolean }) {
  const { t } = useI18n();
  const { me } = useMe();
  const name = fullName(person);
  const noGallery = tree.entitlements?.gallery === false;
  return (
    <div className="prof-column prof-memories">
      <section id="foto" className="prof-section" aria-labelledby="foto-title">
        <h2 id="foto-title" className="h2">{t("mem.photos")}</h2>
        <MediaGallery treeId={tree.id} personId={person.id} personName={name} canEdit={canEdit} redacted={person._private_redacted} locked={noGallery} />
      </section>
      <section id="warisan" className="prof-section" aria-labelledby="warisan-title">
        <h2 id="warisan-title" className="h2">{t("heritage.title.section")}</h2>
        <HeritagePanel
          treeId={tree.id}
          personId={person.id}
          personName={name}
          canAdd={canEdit}
          redacted={person._private_redacted}
          filesLocked={noGallery}
          owner={tree.my_role === "owner"}
        />
      </section>
      <section id="kisah" className="prof-section" aria-labelledby="kisah-title">
        <h2 id="kisah-title" className="h2">{t("mem.stories")}</h2>
        <Comments
          treeId={tree.id}
          personId={person.id}
          personName={name}
          canPost={canEdit || (!person.is_living && !!tree.my_role)}
          meId={me?.id ?? null}
          isOwner={tree.my_role === "owner"}
        />
      </section>
    </div>
  );
}
