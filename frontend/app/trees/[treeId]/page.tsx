"use client";

import { useParams } from "next/navigation";
import Workspace from "@/components/workspace/Workspace";

export default function TreePage() {
  const { treeId } = useParams<{ treeId: string }>();
  return <Workspace key={treeId} treeId={Number(treeId)} />;
}
