// lib/layers.ts: one stack of open layers (dialogs, sheets, popovers, menus), so Escape and the system Back button
// close only the top one (spec-editor §6.3). Plain DOM, no React.
//
// Back: every open layer stands on one extra history entry with the same URL; `history.state.silsilahDepth` says how
// many. Closing a layer with a button leaves its entry behind (calling history.back() there would race with a link
// that closes the menu and navigates); the next layer reuses it, and a Back press that finds only left-over entries
// walks through them at once.

const stack: (() => void)[] = [];
let listening = false;
/** Depth and path of the entry we were last on. */
let last = { depth: 0, path: "" };

const here = (): number => (window.history.state as { silsilahDepth?: number } | null)?.silsilahDepth ?? 0;

/** Give every open layer its history entry. */
function sync() {
  while (here() < stack.length) {
    window.history.pushState({ ...(window.history.state ?? {}), silsilahDepth: here() + 1 }, "");
  }
  last = { depth: here(), path: window.location.pathname };
}

function onKey(e: KeyboardEvent) {
  if (e.key !== "Escape" || !stack.length) return;
  e.preventDefault();
  e.stopPropagation();
  stack[stack.length - 1]();
}

function onPop(e: PopStateEvent) {
  const prev = last;
  last = { depth: here(), path: window.location.pathname };
  if (last.path !== prev.path || last.depth >= prev.depth) return; // another page, or Forward
  if (stack.length) {
    e.stopImmediatePropagation(); // same page: the router has nothing to restore
    stack[stack.length - 1]();
    setTimeout(sync, 0); // it refused (dirty guard) or asked a question: put its entry back
  } else {
    e.stopImmediatePropagation();
    window.history.back(); // only left-over entries: do what the person meant
  }
}

/** Register an open layer. Escape and Back call `close`, which may refuse (dirty guard). Returns the function the
 *  owner calls once the layer is gone, whoever closed it. */
export function pushLayer(close: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  if (!listening) {
    listening = true;
    // Capture: a layer's Escape never reaches the page underneath, and Back is seen before the router sees it.
    document.addEventListener("keydown", onKey, true);
    window.addEventListener("popstate", onPop, true);
  }
  stack.push(close);
  sync();
  return () => {
    const i = stack.lastIndexOf(close);
    if (i >= 0) stack.splice(i, 1);
  };
}

/** The close function of the top layer, or null when nothing is open. */
export function topLayer(): (() => void) | null {
  return stack.length ? stack[stack.length - 1] : null;
}
