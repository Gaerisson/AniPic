// Budget of one upload request. A lot of 30 camera photos (30-40 MB each) in a
// single request exceeded reverse proxy limits; send it in several requests.
export const UPLOAD_REQUEST_BYTES = 200 * 1024 ** 2;

// Splits files, in order, into batches whose total size stays under maxBytes.
// A file larger than the budget travels alone.
export function uploadBatches(files, maxBytes = UPLOAD_REQUEST_BYTES) {
  const batches = [];
  let current = [],
    size = 0;
  for (const file of files) {
    if (current.length && size + file.size > maxBytes) {
      batches.push(current);
      current = [];
      size = 0;
    }
    current.push(file);
    size += file.size;
  }
  if (current.length) batches.push(current);
  return batches;
}
