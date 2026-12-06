// Largest photo AniPic decodes: covers 45-61 MP full-frame and ~102 MP
// medium-format cameras while still rejecting decompression bombs.
export const MAX_IMAGE_PIXELS = 120_000_000;
export const DEFAULT_UPLOAD_MB = 60;
export const MAX_UPLOAD_MB = 200;
const megabytes = (bytes) => Math.round(bytes / 1024 ** 2);
export const tooLarge = (maxBytes) =>
  Object.assign(
    new Error(
      `Photo trop volumineuse (limite : ${megabytes(maxBytes)} Mo par photo).`,
    ),
    { statusCode: 413 },
  );
export const tooManyPixels = () =>
  Object.assign(
    new Error(
      `Image trop grande (limite : ${MAX_IMAGE_PIXELS / 1e6} mégapixels).`,
    ),
    { statusCode: 413 },
  );
// Normalizes multipart and decoder size failures into French 413 errors.
export function uploadFailure(error, maxBytes) {
  if (error?.code === "FST_REQ_FILE_TOO_LARGE") return tooLarge(maxBytes);
  if (/pixel limit/i.test(error?.message || "")) return tooManyPixels();
  return error;
}
// Decoded memory per image: PNG/AVIF cannot shrink on load, so a 16-bit RGBA
// 120 MP file would need ~1 GB in a 2 GB container. JPEG 120 MP stays ~360 MB.
export const DEFAULT_DECODED_BYTES = 512 * 1024 ** 2;
const SAMPLE_BYTES = { uchar: 1, char: 1, ushort: 2, short: 2, uint: 4, int: 4, float: 4, complex: 8, double: 8, dpcomplex: 16 };
export function decodedBytes(metadata) {
  const sample =
    SAMPLE_BYTES[metadata.depth] ??
    Math.ceil((metadata.bitsPerSample || 8) / 8);
  return metadata.width * metadata.height * (metadata.channels || 3) * sample;
}
export const tooHeavy = () =>
  Object.assign(
    new Error(
      "Photo trop lourde à traiter en mémoire (16 bits ou très grande). Exportez-la en JPEG 8 bits.",
    ),
    { statusCode: 413 },
  );
