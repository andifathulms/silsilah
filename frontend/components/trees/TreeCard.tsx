"use client";

import Link from "next/link";
import { ArrowRight, Clock, CreditCard, Ellipsis, Printer, Share2, UserPlus } from "lucide-react";
import Menu, { MenuItem } from "@/components/ui/Menu";
import Tag from "@/components/ui/Tag";
import { relative } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import type { Tree } from "@/lib/types";

export interface TreeCardProps {
  tree: Tree;
  /** Just created on this device: the card enters once. */
  isNew?: boolean;
  /** The clock for "Diubah …", set after mount (server and client HTML match); null before. */
  now: Date | null;
}

/** One tree on Pohon saya (Pohon-saya frame 1): the whole card opens the tree; ⋯ is a sibling over its corner. */
export default function TreeCard({ tree, isNew, now }: TreeCardProps) {
  const { t, locale } = useI18n();
  const people = tree.people_count ?? 0;
  const gens = tree.generation_count ?? 0;
  const owner = tree.my_role === "owner";
  const pending = tree.my_can_review ? tree.pending_count ?? 0 : 0;
  const joiners = tree.join_request_count ?? 0;
  const href = `/trees/${tree.id}`;
  return (
    <li className={`tree-card${isNew ? " is-new" : ""}`}>
      <Link href={href} className="card is-interactive tree-card-link">
        <h2 className="tree-card-name" title={tree.name}>{tree.name}</h2>
        <p className="tree-card-meta">
          {people === 0
            ? t("home.noPeople")
            : gens > 0
              ? t("home.meta", { people, gens })
              : t("home.metaPeople", { people })}
        </p>
        <p className="tree-card-role">
          {tree.plan && <Tag>{tree.plan.name}</Tag>}
          <span>{t(`role.${tree.my_role}`)}</span>
        </p>
        {tree.my_person_name ? (
          <p className="tree-card-you">{t("home.you", { name: tree.my_person_name })}</p>
        ) : (
          <p className="tree-card-you is-none">{t("home.notYou")}</p>
        )}
        {(pending > 0 || joiners > 0) && (
          <p className="tree-card-attn">
            {pending > 0 && (
              <span className="is-pending"><Clock className="icon icon-16" aria-hidden />{t("home.pending", { n: pending })}</span>
            )}
            {joiners > 0 && (
              <span><UserPlus className="icon icon-16" aria-hidden />{t("home.joiners", { n: joiners })}</span>
            )}
          </p>
        )}
        <p className="tree-card-foot">
          {now && tree.last_activity_at ? t("home.changed", { when: relative(tree.last_activity_at, now, locale) }) : " "}
        </p>
      </Link>
      <div className="tree-card-more">
        <Menu
          label={t("home.cardMenu", { name: tree.name })}
          triggerClassName="icon-btn tree-card-more-btn"
          trigger={<Ellipsis className="icon" aria-hidden />}
        >
          <MenuItem icon={<ArrowRight className="icon" aria-hidden />} href={href}>{t("home.menu.open")}</MenuItem>
          {tree.my_role !== "viewer" && (
            <MenuItem icon={<Share2 className="icon" aria-hidden />} href={`${href}?panel=bagikan`}>{t("home.menu.share")}</MenuItem>
          )}
          {owner && (
            <MenuItem icon={<UserPlus className="icon" aria-hidden />} href={`${href}/anggota?tab=undangan`}>{t("home.menu.invite")}</MenuItem>
          )}
          {owner && (
            <MenuItem icon={<CreditCard className="icon" aria-hidden />} href={`${href}/billing`}>{t("home.menu.billing")}</MenuItem>
          )}
          <MenuItem icon={<Printer className="icon" aria-hidden />} href={`${href}/print`}>{t("home.menu.print")}</MenuItem>
        </Menu>
      </div>
    </li>
  );
}
