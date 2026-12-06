import { test } from "node:test";
import assert from "node:assert/strict";
import { uploadBatches } from "../src/upload-batches.js";

const f = (name, mb) => ({ name, size: mb * 1024 ** 2 });

test("a lot of large photos is split under the request budget", () => {
  // 30 photos of 40 MB in one request (1.2 GB) exceeded the proxy limit.
  const files = Array.from({ length: 30 }, (_, i) => f("p" + i, 40));
  const batches = uploadBatches(files, 200 * 1024 ** 2);
  assert.equal(batches.length, 6);
  assert.ok(batches.every((b) => b.length === 5));
  assert.deepEqual(batches.flat(), files);
});

test("small photos stay in one request and a single huge photo goes alone", () => {
  const small = [f("a", 2), f("b", 3)];
  assert.deepEqual(uploadBatches(small, 200 * 1024 ** 2), [small]);
  const mixed = [f("a", 10), f("big", 250), f("b", 10)];
  assert.deepEqual(
    uploadBatches(mixed, 200 * 1024 ** 2).map((b) => b.map((x) => x.name)),
    [["a"], ["big"], ["b"]],
  );
});
