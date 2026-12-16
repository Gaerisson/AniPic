import { test } from "node:test";
import assert from "node:assert/strict";
import { makeThumbnails, PREVIEW_DIRECT_BYTES } from "../src/upload-thumbs.js";

const file = (name, size, type = "image/jpeg") => ({ name, size, type });

test("large photos get a small thumbnail, one decode at a time", async () => {
  // 30 camera photos decoded at full size made mobile tabs crash.
  let active = 0,
    peak = 0;
  const shrink = async (f) => {
    active++;
    peak = Math.max(peak, active);
    await new Promise((r) => setTimeout(r, 5));
    active--;
    return "thumb:" + f.name;
  };
  const files = [
    file("big1.jpg", 40 * 1024 ** 2),
    file("small.jpg", PREVIEW_DIRECT_BYTES - 1),
    file("big2.jpg", 35 * 1024 ** 2),
    file("clip.mp4", 50 * 1024 ** 2, "video/mp4"),
  ];
  const urls = await makeThumbnails(files, {
    shrink,
    direct: (f) => "direct:" + f.name,
  });
  assert.deepEqual(urls, [
    "thumb:big1.jpg",
    "direct:small.jpg",
    "thumb:big2.jpg",
    null,
  ]);
  assert.equal(peak, 1);
});

test("a photo the browser cannot shrink shows no preview instead of failing", async () => {
  const urls = await makeThumbnails([file("raw.jpg", 30 * 1024 ** 2)], {
    shrink: async () => {
      throw new Error("decode");
    },
    direct: () => "direct",
  });
  assert.deepEqual(urls, [null]);
});

test("stopping early leaves the remaining previews undone", async () => {
  let calls = 0;
  const signal = { aborted: false };
  const urls = await makeThumbnails([file("a.jpg", 9e7), file("b.jpg", 9e7)], {
    shrink: async () => {
      calls++;
      signal.aborted = true;
      return "t";
    },
    direct: () => "d",
    signal,
  });
  assert.equal(calls, 1);
  assert.deepEqual(urls, ["t", null]);
});
