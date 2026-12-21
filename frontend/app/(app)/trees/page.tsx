"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Link2, Plus, Sprout, Users } from "lucide-react";
import { api } from "@/lib/api";
import { isAuthenticated } from "@/lib/auth";
import type { Tree, User } from "@/lib/types";
import TopBar from "@/components/TopBar";
import CodeEntry from "@/components/join/CodeEntry";
import MyJoinRequests from "@/components/join/MyJoinRequests";
import Modal from "@/components/Modal";
import { humanizeError } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";
import { genderClass, initials } from "@/lib/people";

export default function HomePage() {
  const router = useRouter();
  const { t } = useI18n();
  const [user, setUser] = useState<User | null>(null);
  const [trees, setTrees] = useState<Tree[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (!isAuthenticated()) {
      router.replace("/login");
      return;
    }
    api.me().then(setUser).catch(() => {});
    api.listTrees().then(setTrees).catch((err) => setError(humanizeError(err, t)));
  }, [router]);

  const h = new Date().getHours();
  const greeting =
    h < 12 ? t("home.greetMorning") : h < 18 ? t("home.greetAfternoon") : t("home.greetEvening");

  return (
    <>
      <TopBar />
      <div className="container home">
        <header className="home-head">
          <div>
            <div className="eyebrow">{greeting}{user ? `, ${user.username}` : ""}</div>
            <h1 className="home-title">{t("home.title")}</h1>
            <p className="muted home-sub">{t("home.subtitle")}</p>
          </div>
          {trees && trees.length > 0 && (
            <button className="primary" onClick={() => setCreating(true)}>
              <Plus size={16} /> {t("home.newTree")}
            </button>
          )}
        </header>

        {error && <div className="error">{error}</div>}

        <MyJoinRequests />

        {trees === null ? (
          <div className="tree-grid" aria-busy="true">
            {[0, 1, 2].map((i) => (
              <div key={i} className="card skeleton-card" />
            ))}
          </div>
        ) : trees.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon"><Sprout size={26} /></div>
            <h2 className="empty-title">{t("home.emptyTitle")}</h2>
            <p className="muted">{t("home.emptyText")}</p>
            <div className="start-choices">
              <button className="primary" onClick={() => setCreating(true)}>
                <Plus size={16} /> {t("home.createTree")}
              </button>
              <span className="muted text-sm">{t("joincode.or")}</span>
              <CodeEntry />
            </div>
          </div>
        ) : (
          <div className="tree-grid">
            {trees.map((tr) => (
              <TreeCard key={tr.id} tree={tr} />
            ))}
            <button className="tree-card tree-card-new" onClick={() => setCreating(true)}>
              <span className="empty-icon"><Plus size={22} /></span>
              <span>{t("home.plantNew")}</span>
            </button>
          </div>
        )}
        {trees && trees.length > 0 && (
          <div className="home-code">
            <CodeEntry compact />
          </div>
        )}
      </div>

      {creating && (
        <Modal title={t("home.plantNew")} subtitle={t("home.plantSub")} onClose={() => setCreating(false)}>
          <CreateTreeForm
            onCancel={() => setCreating(false)}
            onCreate={async (name) => {
              const tree = await api.createTree(name);
              router.push(`/trees/${tree.id}`);
            }}
          />
        </Modal>
      )}
    </>
  );
}

function TreeCard({ tree }: { tree: Tree }) {
  const { t } = useI18n();
  const people = tree.people_count ?? 0;
  const gens = tree.generation_count ?? 0;
  const preview = tree.preview_people ?? [];
  const more = Math.max(0, people - preview.length);
  const role = t(`role.${tree.my_role}`);

  return (
    <Link href={`/trees/${tree.id}`} className="card card-hover tree-card">
      {preview.length > 0 ? (
        <div className="faces" aria-hidden>
          {preview.map((p) => (
            <span key={p.id} className={`avatar ${genderClass(p.gender)}`}>{initials(p.name)}</span>
          ))}
          {more > 0 && <span className="avatar more num">+{more}</span>}
        </div>
      ) : (
        <div className="faces" aria-hidden>
          <span className="avatar brand-av"><Sprout size={16} /></span>
        </div>
      )}
      <h2 className="tree-card-name">{tree.name}</h2>
      {tree.plan && tree.plan.code !== "gratis" && (
        <span className={`plan-badge sm ${tree.plan.family}`}>{tree.plan.name}</span>
      )}
      <div className="tree-card-meta num">
        {people === 0 ? (
          <span>{t("home.noPeopleYet")}</span>
        ) : (
          <>
            <span>{t("tree.people", { count: people })}</span>
            {gens > 0 && (
              <>
                <span aria-hidden>·</span>
                <span>{t(gens === 1 ? "home.generation" : "home.generations", { n: gens })}</span>
              </>
            )}
          </>
        )}
      </div>
      <div className="tree-card-foot">
        <span className={tree.my_role === "owner" ? "role-owner" : ""}>{role}</span>
        <span className="tree-card-icons">
          <span className="row gap-xs" title={t("home.membersCount", { n: tree.member_count })}>
            <Users size={14} />
            <span className="num">{tree.member_count}</span>
          </span>
          {tree.is_public_link_enabled && (
            <span title={t("home.shared")} aria-label={t("home.shared")}>
              <Link2 size={14} />
            </span>
          )}
        </span>
      </div>
    </Link>
  );
}

function CreateTreeForm({
  onCreate,
  onCancel,
}: {
  onCreate: (name: string) => Promise<void>;
  onCancel: () => void;
}) {
  const { t } = useI18n();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (!name.trim()) return;
        setBusy(true);
        setError(null);
        try {
          await onCreate(name.trim());
        } catch (err) {
          setError(humanizeError(err, t));
          setBusy(false);
        }
      }}
    >
      <label htmlFor="new-tree-name">{t("tree.nameLabel")}</label>
      <input
        id="new-tree-name"
        placeholder={t("home.placeholder")}
        value={name}
        onChange={(e) => setName(e.target.value)}
        autoComplete="off"
        required
      />
      {error && <div className="error">{error}</div>}
      <div className="form-actions">
        <button type="button" onClick={onCancel}>{t("common.cancel")}</button>
        <button className="primary" type="submit" disabled={busy || !name.trim()}>
          {busy ? t("home.creating") : t("home.createTree")}
        </button>
      </div>
    </form>
  );
}
