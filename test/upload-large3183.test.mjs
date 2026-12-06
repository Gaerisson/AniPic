import { test } from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { fixture, login, animal } from "./helpers.mjs";

// A full-frame camera JPEG: 8256×5504 (45 MP), about 37 MB.
async function cameraJpeg() {
  const w = 8256,
    h = 5504;
  const grain = await sharp({
    create: {
      width: w / 4,
      height: h / 4,
      channels: 3,
      noise: { type: "gaussian", mean: 128, sigma: 60 },
    },
  })
    .png()
    .toBuffer();
  return sharp(grain)
    .resize(w, h, { kernel: "nearest" })
    .jpeg({ quality: 95, chromaSubsampling: "4:4:4" })
    .toBuffer();
}
function multipart(field, filename, data) {
  const boundary = "anipic-large-upload";
  return {
    boundary,
    payload: Buffer.concat([
      Buffer.from(
        `--${boundary}\r\nContent-Disposition: form-data; name="${field}"; filename="${filename}"\r\nContent-Type: image/jpeg\r\n\r\n`,
      ),
      data,
      Buffer.from(`\r\n--${boundary}--\r\n`),
    ]),
  };
}
const send = (app, headers, url, field, filename, data) => {
  const body = multipart(field, filename, data);
  return app.inject({
    method: "POST",
    url,
    headers: {
      ...headers,
      "content-type": `multipart/form-data; boundary=${body.boundary}`,
    },
    payload: body.payload,
  });
};

test("a 30-40 MB, 45 MP camera photo is accepted by default on fiches and inbox", async (t) => {
  delete process.env.MAX_UPLOAD_MB;
  const { app, db } = await fixture(t);
  const { headers } = await login(app);
  const data = await cameraJpeg();
  assert.ok(data.length > 30 * 1024 ** 2 && data.length < 40 * 1024 ** 2);
  const id = animal(db);
  const fiche = await send(
    app,
    headers,
    `/api/animals/${id}/photos`,
    "photos",
    "IMG_0001.jpg",
    data,
  );
  assert.equal(fiche.statusCode, 200, fiche.body);
  const blob = db.prepare("SELECT * FROM blobs").get();
  assert.equal(blob.width, 8256);
  assert.equal(blob.size, data.length);
  const inbox = await send(
    app,
    headers,
    "/api/inbox/photos",
    "photo",
    "IMG_0002.jpg",
    Buffer.concat([data.subarray(0, -2), Buffer.from([0x00]), data.subarray(-2)]),
  );
  assert.equal(inbox.statusCode, 201, inbox.body);
});

test("an upload above the limit is refused with a French message giving the limit", async (t) => {
  const { app, db } = await fixture(t, { maxUploadBytes: 1024 ** 2 });
  const { headers } = await login(app);
  const data = await sharp({
    create: {
      width: 1400,
      height: 1400,
      channels: 3,
      noise: { type: "gaussian", mean: 128, sigma: 60 },
    },
  })
    .jpeg({ quality: 100 })
    .toBuffer();
  assert.ok(data.length > 1024 ** 2);
  for (const [url, field] of [
    [`/api/animals/${animal(db)}/photos`, "photos"],
    ["/api/inbox/photos", "photo"],
  ]) {
    const r = await send(app, headers, url, field, "big.jpg", data);
    assert.equal(r.statusCode, 413, r.body);
    assert.match(r.json().error, /trop volumineuse.*1 Mo/);
  }
  assert.equal(db.prepare("SELECT COUNT(*) n FROM blobs").get().n, 0);
});

test("an image above the pixel limit gets a clear 413 instead of a decoder error", async (t) => {
  const { app, db } = await fixture(t);
  const { headers } = await login(app);
  const huge = await sharp({
    create: { width: 13000, height: 10000, channels: 3, background: "#888" },
  })
    .jpeg({ quality: 50 })
    .toBuffer();
  const r = await send(
    app,
    headers,
    `/api/animals/${animal(db)}/photos`,
    "photos",
    "huge.jpg",
    huge,
  );
  assert.equal(r.statusCode, 413, r.body);
  assert.match(r.json().error, /mégapixels/);
});

test("an image whose decoded size exceeds the memory budget is refused before decoding", async (t) => {
  const { app, db } = await fixture(t, { maxDecodedBytes: 8 * 1024 ** 2 });
  const { headers } = await login(app);
  // 1500×1000 RGBA 16-bit = 12 MB decoded, above the 8 MB budget.
  const deep = await sharp({
    create: { width: 1500, height: 1000, channels: 4, background: "#88888880" },
  })
    .toColourspace("rgb16")
    .png()
    .toBuffer();
  assert.equal((await sharp(deep).metadata()).depth, "ushort");
  const r = await send(
    app,
    headers,
    `/api/animals/${animal(db)}/photos`,
    "photos",
    "deep.png",
    deep,
  );
  assert.equal(r.statusCode, 413, r.body);
  assert.match(r.json().error, /mémoire|trop lourde/);
  // The same pixels in 8-bit JPEG stay well within the budget.
  const jpeg = await sharp(deep).jpeg().toBuffer();
  const ok = await send(
    app,
    headers,
    `/api/animals/${animal(db, "Pixel")}/photos`,
    "photos",
    "ok.jpg",
    jpeg,
  );
  assert.equal(ok.statusCode, 200, ok.body);
});
