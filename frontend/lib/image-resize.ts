// lib/image-resize.ts: shrinks a photo in the browser before it is uploaded (07 Task 22.7, spec-pages §1.10), so an
// 8 MB phone photo arrives as a JPEG of at most `maxEdge` px instead of being refused.

const SMALL_ENOUGH = 2 * 1024 * 1024;

/** The photo as a JPEG whose longest edge is at most `maxEdge`. Returns the original when it is already within
 *  `maxEdge` and under 2 MB, or when the browser cannot decode it (the server then judges it). */
export async function resizeImage(file: File, maxEdge = 2048, quality = 0.85): Promise<File> {
  if (typeof createImageBitmap !== "function" || typeof document === "undefined") return file;
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    return file;
  }
  try {
    const { width, height } = bitmap;
    const longest = Math.max(width, height);
    if (longest <= maxEdge && file.size <= SMALL_ENOUGH) return file;
    const scale = Math.min(1, maxEdge / longest);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    if (!blob) return file;
    const name = file.name.replace(/\.[^.]*$/, "") + ".jpg";
    return new File([blob], name, { type: "image/jpeg", lastModified: file.lastModified });
  } finally {
    bitmap.close();
  }
}
