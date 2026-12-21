import { getSharePayload } from "@/lib/share-server";
import { ShareFailed } from "./DeadLink";
import ShareView from "./ShareView";

/** The whole shared tree, fetched on the server and streamed into the page: the browser never asks for it again. */
export default async function ShareTreeData({ token }: { token: string }) {
  const payload = await getSharePayload(token);
  if (!payload) return <ShareFailed />;
  return <ShareView payload={payload} />;
}
