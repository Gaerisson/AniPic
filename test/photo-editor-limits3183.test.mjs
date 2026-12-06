import { test } from "node:test";
import assert from "node:assert/strict";
import {
  editorFileProblem,
  editorSizeProblem,
} from "../shared/photo-limits.mjs";

const mb = 1024 ** 2;
test("photo studio opens 30-40 MB camera photos up to 61 MP", () => {
  assert.equal(editorFileProblem({ size: 38 * mb, type: "image/jpeg" }), null);
  assert.equal(editorSizeProblem(8256, 5504), null);
  assert.equal(editorSizeProblem(9504, 6336), null);
});
test("photo studio still refuses unsupported, oversized or huge images", () => {
  assert.match(
    editorFileProblem({ size: 61 * mb, type: "image/jpeg" }),
    /60 Mo/,
  );
  assert.match(editorFileProblem({ size: mb, type: "image/gif" }), /JPEG/);
  assert.match(editorSizeProblem(11648, 8736), /mégapixels/);
  assert.match(editorSizeProblem(13000, 1000), /12 000 px/);
});
