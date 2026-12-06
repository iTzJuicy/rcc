import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { Readable } from "node:stream";
import { copyGridFsFiles, copyUploadDirectories } from "../scripts/backup.js";

test("backup copies local uploads while tolerating absent storage directories", async (t) => {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "cms-backup-test-"));
  t.after(() => fs.rm(tempDir, { recursive: true, force: true }));

  const source = path.join(tempDir, "source");
  await fs.mkdir(source);
  await fs.writeFile(path.join(source, "photo.webp"), "image-bytes");
  const destination = path.join(tempDir, "backup", "uploads");

  const copied = await copyUploadDirectories(
    [
      { name: "root", path: source },
      { name: "backend", path: path.join(tempDir, "missing") },
    ],
    destination
  );

  assert.deepEqual(copied, ["root"]);
  assert.equal(await fs.readFile(path.join(destination, "root", "photo.webp"), "utf8"), "image-bytes");
});

test("backup streams GridFS models to files and returns a restore manifest", async (t) => {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "cms-gridfs-backup-test-"));
  t.after(() => fs.rm(tempDir, { recursive: true, force: true }));

  const file = {
    _id: "gridfs-id",
    filename: "../building.glb",
    length: 10,
    contentType: "model/gltf-binary",
    metadata: { source: "test" },
  };
  const bucket = {
    find: () => ({ toArray: async () => [file] }),
    openDownloadStream: () => Readable.from([Buffer.from("model-data")]),
  };

  const manifest = await copyGridFsFiles(bucket, tempDir);

  assert.equal(manifest.length, 1);
  assert.equal(manifest[0].filename, "../building.glb");
  assert.equal(await fs.readFile(path.join(tempDir, manifest[0].backupFile), "utf8"), "model-data");
});
