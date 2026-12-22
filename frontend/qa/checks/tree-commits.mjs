// tree-commits: dragging the canvas for two seconds never re-renders TreeView (DECISIONS §8.6): the camera writes the
// transform itself. TreeView counts its commits in window.__silsilahQa.treeCommits in QA builds.
export const scope = "page";
export async function run({ page }) {
  const canvas = page.locator('[data-testid="tree-canvas"]').first();
  if (!(await page.locator("[data-tree-world]").count())) return [];
  // Owner ruling 22 Dec: a tree that cannot be panned (the landing's TreeScene) has no camera to check.
  if (!(await canvas.count())) return [];
  const read = () => page.evaluate(() => window.__silsilahQa?.treeCommits ?? null);
  const before = await read();
  if (before === null) return ["window.__silsilahQa.treeCommits is missing"];
  const box = await canvas.boundingBox();
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  for (let i = 1; i <= 60; i++) {
    await page.mouse.move(x - i * 5, y - i);
    await page.evaluate(() => new Promise((r) => setTimeout(r, 33)));
  }
  const after = await read(); // before the button goes up: releasing may save the view once
  await page.mouse.up();
  return after === before ? [] : [`${after - before} commits during a 2 s pan`];
}
