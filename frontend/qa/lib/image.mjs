// qa/lib/image.mjs: picture work done in a blank browser page, so the kit needs no image library.
const url = (buf, type = "image/png") => `data:${type};base64,${buf.toString("base64")}`;

/** The share of pixels that differ by more than 8 in any channel. */
export function pixelDiff(page, a, b) {
  return page.evaluate(async ([ua, ub]) => {
    const load = async (u) => {
      const img = await createImageBitmap(await (await fetch(u)).blob());
      const c = new OffscreenCanvas(img.width, img.height);
      const g = c.getContext("2d");
      g.drawImage(img, 0, 0);
      return g.getImageData(0, 0, img.width, img.height);
    };
    const [x, y] = await Promise.all([load(ua), load(ub)]);
    if (x.width !== y.width || x.height !== y.height) return 1;
    let n = 0;
    for (let i = 0; i < x.data.length; i += 4) {
      if (Math.abs(x.data[i] - y.data[i]) > 8 || Math.abs(x.data[i + 1] - y.data[i + 1]) > 8 || Math.abs(x.data[i + 2] - y.data[i + 2]) > 8) n++;
    }
    return n / (x.width * x.height);
  }, [url(a), url(b)]);
}

/** The top-left `width` x `height` of a PNG as a JPEG buffer. */
export async function cropJpeg(page, png, width, height, quality = 75) {
  const data = await page.evaluate(async ([u, w, h, q]) => {
    const img = await createImageBitmap(await (await fetch(u)).blob());
    const c = new OffscreenCanvas(w, Math.min(h, img.height));
    const g = c.getContext("2d");
    g.drawImage(img, 0, 0);
    const bytes = new Uint8Array(await (await c.convertToBlob({ type: "image/jpeg", quality: q })).arrayBuffer());
    let s = "";
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(s);
  }, [url(png), width, height, quality / 100]);
  return Buffer.from(data, "base64");
}

/** { width, height, corners: ["r,g,b" x 4] | null }: a corner is null when its 8 x 8 px are not one colour. */
export function inspect(page, buf, type = "image/png") {
  return page.evaluate(async (u) => {
    const img = await createImageBitmap(await (await fetch(u)).blob());
    const c = new OffscreenCanvas(img.width, img.height);
    const g = c.getContext("2d");
    g.drawImage(img, 0, 0);
    const patch = (x, y) => {
      const d = g.getImageData(x, y, 8, 8).data;
      for (let i = 4; i < d.length; i += 4) if (d[i] !== d[0] || d[i + 1] !== d[1] || d[i + 2] !== d[2]) return null;
      return `${d[0]},${d[1]},${d[2]}`;
    };
    return { width: img.width, height: img.height, corners: [patch(0, 0), patch(img.width - 8, 0), patch(0, img.height - 8), patch(img.width - 8, img.height - 8)] };
  }, url(buf, type));
}
