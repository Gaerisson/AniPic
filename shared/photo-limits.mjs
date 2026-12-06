// The photo studio decodes in the browser: keep its limits lower than the
// server's while still opening full-frame camera files (up to 61 MP).
export const EDITOR_MAX_BYTES = 60 * 1024 ** 2;
export const EDITOR_MAX_PIXELS = 64_000_000;
export const EDITOR_MAX_SIDE = 12000;
export function editorFileProblem(file) {
  if (!/^image\/(jpeg|png|webp|avif)$/.test(file.type) || file.size > EDITOR_MAX_BYTES)
    return "Utilisez JPEG, PNG, WebP ou AVIF, jusqu’à 60 Mo.";
  return null;
}
export function editorSizeProblem(width, height) {
  if (width * height > EDITOR_MAX_PIXELS || Math.max(width, height) > EDITOR_MAX_SIDE)
    return "Photo limitée à 64 mégapixels et 12 000 px par côté.";
  return null;
}
