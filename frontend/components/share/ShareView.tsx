"use client";

import { useEffect } from "react";
import dynamic from "next/dynamic";
import type { PublicShare } from "@/lib/types";
import { useShare } from "./ShareState";
import TreeFrameSkeleton from "./TreeFrameSkeleton";

// The frame's code is a chunk of its own (owner ruling, 21 Dec): a cover visit does not download it (frame-code.ts).
const ShareBody = dynamic(() => import("./ShareBody"), { loading: () => <TreeFrameSkeleton /> });

/**
 * The shared tree or branch, read-only. The payload comes from the server (ShareTreeData) and is already redacted
 * for this audience; the browser never fetches it again. While the cover shows, it only hands the payload to the page.
 */
export default function ShareView({ payload }: { payload: PublicShare }) {
  const { cover, setPayload } = useShare();
  useEffect(() => setPayload(payload), [payload, setPayload]);
  if (cover === "open") return null;
  return <ShareBody payload={payload} />;
}
