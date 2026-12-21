import { notFound } from "next/navigation";
import QaTree from "./QaTree";

/** One tree full-bleed with no chrome, for the QA gate's tree rows (CONTRACTS §8, §9.5). Only in builds with
 * NEXT_PUBLIC_QA=1. */
export default async function QaTreePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (process.env.NEXT_PUBLIC_QA !== "1") notFound();
  const sp = await searchParams;
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  return <QaTree tree={one("tree") ?? "rahman"} audience={one("audience") === "public" ? "public" : "member"}
    preset={one("preset") ?? "auto"} view={one("view") ?? "lineage"} start={one("start")} selected={one("selected")}
    centred={one("centred")} you={one("you")} k={one("k")} folds={one("folds")} theme={one("theme")} pending={one("pending")} />;
}
