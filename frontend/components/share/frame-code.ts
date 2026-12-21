// The code of the share page's frame (top bar, tree, list, panel). Not part of the first download of a cover visit
// (owner ruling, 21 Dec: /share keeps 170 KB): it starts when the visitor reaches for the cover's buttons, and the
// cover leaves once it is here. Visits without the cover get it with the page (next/dynamic preloads what renders).

let loading: Promise<unknown> | null = null;

export function loadFrame(): Promise<unknown> {
  loading ??= Promise.all([
    import("./ShareHeader"),
    import("./ShareBody"),
    import("@/components/tree-view/TreeView"),
  ]).catch((e) => {
    loading = null; // a later tap tries again
    throw e;
  });
  return loading;
}
