import dotenv from "dotenv";
import path from "path";
import fs from "fs";
import mongoose from "mongoose";
import { pipeline } from "node:stream/promises";
import { Readable } from "node:stream";
import { fileURLToPath } from "node:url";

const backendDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
dotenv.config({ path: path.join(backendDirectory, ".env") });

import User from "../models/User.js";
import Service from "../models/Service.js";
import Project from "../models/Project.js";
import Category from "../models/Category.js";
import Testimonial from "../models/Testimonial.js";
import Stat from "../models/Stat.js";
import Enquiry from "../models/Enquiry.js";
import Media from "../models/Media.js";
import SiteSetting from "../models/SiteSetting.js";
import ContentBlock from "../models/ContentBlock.js";
import ModelAsset from "../models/ModelAsset.js";

import { connectDB } from "../config/db.js";

export function safeFilename(filename) {
  return path.basename(filename || "asset").replace(/[^a-zA-Z0-9._-]/g, "_") || "asset";
}

export async function downloadAsset(url, destination) {
  const response = await fetch(url);
  if (!response.ok || !response.body) {
    throw new Error(`Could not download a Cloudinary asset (HTTP ${response.status}).`);
  }
  await fs.promises.mkdir(path.dirname(destination), { recursive: true });
  await pipeline(Readable.fromWeb(response.body), fs.createWriteStream(destination));
}

export async function copyUploadDirectories(sources, destination) {
  const copied = [];
  for (const source of sources) {
    try {
      await fs.promises.access(source.path);
      await fs.promises.cp(source.path, path.join(destination, source.name), {
        recursive: true,
      });
      copied.push(source.name);
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }
  await fs.promises.mkdir(destination, { recursive: true });
  return copied;
}

export async function copyGridFsFiles(bucket, destination) {
  const files = await bucket.find({}).toArray();
  await fs.promises.mkdir(destination, { recursive: true });
  const manifest = [];
  for (const file of files) {
    const backupFile = `${file._id}-${safeFilename(file.filename)}`;
    await pipeline(
      bucket.openDownloadStream(file._id),
      fs.createWriteStream(path.join(destination, backupFile))
    );
    manifest.push({
      id: file._id,
      filename: file.filename,
      length: file.length,
      contentType: file.contentType,
      metadata: file.metadata,
      backupFile,
    });
  }
  return manifest;
}

async function backup() {
  try {
    const connection = await connectDB();
    if (!connection?.connection?.db) {
      throw new Error("Cannot create a backup without a database connection.");
    }

    const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
    const backupDir = path.join(backendDirectory, "backups", `backup-${timestamp}`);

    await fs.promises.mkdir(backupDir, { recursive: true });

    const collections = [
      { name: "users.json", model: User },
      { name: "services.json", model: Service },
      { name: "projects.json", model: Project },
      { name: "categories.json", model: Category },
      { name: "testimonials.json", model: Testimonial },
      { name: "stats.json", model: Stat },
      { name: "enquiries.json", model: Enquiry },
      { name: "media.json", model: Media },
      { name: "settings.json", model: SiteSetting },
      { name: "content-blocks.json", model: ContentBlock },
      { name: "model-assets.json", model: ModelAsset },
    ];

    const collectionData = new Map();
    for (const col of collections) {
      const data = await col.model.find().lean();
      const filePath = path.join(backupDir, col.name);
      await fs.promises.writeFile(filePath, JSON.stringify(data, null, 2), "utf8");
      collectionData.set(col.name, data);
      console.log(`[Backup] Dumped ${data.length} records into ${col.name}`);
    }

    const uploadSources = [
      { name: "backend", path: path.join(backendDirectory, "public", "uploads") },
      { name: "root", path: path.resolve(backendDirectory, "..", "public", "uploads") },
    ];
    await copyUploadDirectories(uploadSources, path.join(backupDir, "uploads"));

    const gridFsBucket = new mongoose.mongo.GridFSBucket(connection.connection.db, {
      bucketName: "models",
    });
    const gridFsDirectory = path.join(backupDir, "gridfs-models");
    const gridFsManifest = await copyGridFsFiles(gridFsBucket, gridFsDirectory);
    await fs.promises.writeFile(
      path.join(backupDir, "gridfs-models.json"),
      JSON.stringify(gridFsManifest, null, 2),
      "utf8"
    );

    const cloudinaryAssets = [];
    const mediaRecords = collectionData.get("media.json") || [];
    const modelAssets = collectionData.get("model-assets.json") || [];
    for (const asset of [
      ...mediaRecords.map((record) => ({ ...record, kind: "media" })),
      ...modelAssets.map((record) => ({ ...record, kind: "model" })),
    ]) {
      if (asset.storage !== "cloudinary" && !String(asset.url || "").includes("res.cloudinary.com/")) {
        continue;
      }
      if (!asset.url) continue;

      const directory = path.join(backupDir, "cloudinary", asset.kind);
      const backupFile = `${safeFilename(asset._id)}-${safeFilename(asset.filename || asset.public_id)}`;
      await downloadAsset(asset.url, path.join(directory, backupFile));
      cloudinaryAssets.push({
        id: asset._id,
        kind: asset.kind,
        url: asset.url,
        public_id: asset.public_id,
        backupFile: path.join("cloudinary", asset.kind, backupFile),
      });
    }
    await fs.promises.writeFile(
      path.join(backupDir, "cloudinary-assets.json"),
      JSON.stringify(cloudinaryAssets, null, 2),
      "utf8"
    );

    console.log(`[Backup Completed] All database records archived into: ${backupDir}`);
    process.exit(0);
  } catch (err) {
    console.error(`[Backup Error]`, err);
    process.exit(1);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  backup();
}
