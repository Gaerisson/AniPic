// Upload previews: decoding 30 camera photos (40 MB, 45 MP) at full size in
// <img> tags exhausted memory on phones. Small files are shown as they are;
// large ones are shrunk one at a time to a small thumbnail.
export const PREVIEW_DIRECT_BYTES = 4 * 1024 ** 2;
const THUMB_SIZE = 320;

export async function makeThumbnails(files, { shrink, direct, signal } = {}) {
  const urls = files.map(() => null);
  for (const [i, file] of files.entries()) {
    if (signal?.aborted) break;
    if (!file.type?.startsWith("image/")) continue;
    if (file.size <= PREVIEW_DIRECT_BYTES) {
      urls[i] = direct(file);
      continue;
    }
    try {
      urls[i] = await shrink(file);
    } catch {
      urls[i] = null;
    }
  }
  return urls;
}

// Browser implementation: decode, draw into a small canvas, keep a JPEG blob.
export async function shrinkInBrowser(file) {
  const bitmap = await createImageBitmap(file, {
    resizeWidth: THUMB_SIZE,
    resizeQuality: "low",
  });
  try {
    const scale = Math.min(1, THUMB_SIZE / bitmap.width);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas
      .getContext("2d")
      .drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((resolve, reject) =>
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("thumbnail"))),
        "image/jpeg",
        0.7,
      ),
    );
    return URL.createObjectURL(blob);
  } finally {
    bitmap.close?.();
  }
}
