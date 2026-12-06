import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import mongoose from "mongoose";
import { protectAdmin, requirePermission } from "../middleware/auth.js";
import { upload } from "../middleware/upload.js";
import { cloudinary, isConfigured } from "../config/cloudinary.js";
import { invalidatePublicCache } from "../utils/publicCache.js";

import {
  adminGetDashboard,
  adminGetEnquiries,
  adminUpdateStatus,
  adminDeleteEnquiry,
  adminExportCSV,
} from "../controllers/enquiryController.js";

import {
  adminGetServices,
  adminCreateService,
  adminUpdateService,
  adminDeleteService,
  adminReorderServices,
} from "../controllers/serviceController.js";

import {
  adminGetProjects,
  adminCreateProject,
  adminUpdateProject,
  adminDeleteProject,
  adminReorderProjects,
} from "../controllers/projectController.js";

import {
  adminGetCategories,
  adminCreateCategory,
  adminUpdateCategory,
  adminDeleteCategory,
} from "../controllers/categoryController.js";

import {
  adminGetTestimonials,
  adminCreateTestimonial,
  adminUpdateTestimonial,
  adminDeleteTestimonial,
  adminReorderTestimonials,
} from "../controllers/testimonialController.js";

import {
  adminGetStats,
  adminCreateStat,
  adminUpdateStat,
  adminDeleteStat,
  adminReorderStats,
} from "../controllers/statController.js";

import {
  adminGetMedia,
  adminUploadMedia,
  adminDeleteMedia,
} from "../controllers/mediaController.js";
import {
  adminDeleteModelAsset,
  adminGetModelAssets,
} from "../controllers/modelAssetController.js";
import ModelAsset from "../models/ModelAsset.js";

import {
  adminGetSettings,
  adminUpdateSettings,
} from "../controllers/settingController.js";

import {
  getContentByKey,
  updateContentByKey,
} from "../controllers/contentController.js";

const router = express.Router();

function requireMediaOrProjectPermission(req, res, next) {
  const role = req.user?.role;
  const permissions = req.user?.permissions || {};
  if (role === "admin" || role === "superadmin") return next();

  const canManage = ["media", "projects"].some((key) => (
    (role === "editor" && permissions[key] === undefined) || permissions[key] === true
  ));
  if (canManage) return next();

  return res.status(403).json({
    success: false,
    message: "Access denied. You need media or project management permission.",
  });
}

// ── 3D Model Upload (local storage, GLB/GLTF only) ──────────────────────────
const model3dUploadDir = path.resolve("public/uploads/models");
if (!fs.existsSync(model3dUploadDir)) {
  fs.mkdirSync(model3dUploadDir, { recursive: true });
}

function trimDashes(value) {
  let start = 0;
  let end = value.length;
  while (start < end && value[start] === "-") start++;
  while (end > start && value[end - 1] === "-") end--;
  return value.slice(start, end);
}

const model3dStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, model3dUploadDir),
  filename: (_req, _file, cb) => {
    const ext = path.extname(_file.originalname).toLowerCase() === ".gltf" ? ".gltf" : ".glb";
    const sanitized = path.basename(_file.originalname, ext)
      .normalize("NFKC")
      .replace(/[^a-zA-Z0-9._-]+/g, "-")
      .slice(0, 100);
    const originalBase = trimDashes(sanitized) || "model";
    cb(null, `${crypto.randomUUID()}-${originalBase}${ext}`);
  },
});

const MODEL_MIME_TYPES_BY_EXTENSION = {
  ".glb": ["model/gltf-binary", "application/octet-stream"],
  ".gltf": ["model/gltf+json", "application/json"],
};

const upload3dModel = multer({
  storage: model3dStorage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB limit (Cloudinary raw upload limit)
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (MODEL_MIME_TYPES_BY_EXTENSION[ext]?.includes(file.mimetype)) {
      cb(null, true);
    } else {
      const err = new Error("Only .glb and .gltf files are allowed.");
      err.status = 400;
      cb(err, false);
    }
  },
});

// Require admin authentication for all routes
router.use(protectAdmin);

// Invalidate public GET cache whenever an admin mutates content/records
router.use((req, res, next) => {
  if (["POST", "PUT", "PATCH", "DELETE"].includes(req.method)) {
    res.on("finish", () => {
      if (res.statusCode >= 200 && res.statusCode < 400) {
        invalidatePublicCache();
      }
    });
  }
  next();
});

// Dashboard (accessible to any authenticated admin)
router.get("/dashboard", adminGetDashboard);

// Services
router.get("/services", requirePermission("services"), adminGetServices);
router.post("/services", requirePermission("services"), adminCreateService);
router.post("/services/reorder", requirePermission("services"), adminReorderServices);
router.put("/services/:id", requirePermission("services"), adminUpdateService);
router.delete("/services/:id", requirePermission("services"), adminDeleteService);

// Projects
router.get("/projects", requirePermission("projects"), adminGetProjects);
router.post("/projects", requirePermission("projects"), adminCreateProject);
router.post("/projects/reorder", requirePermission("projects"), adminReorderProjects);
router.put("/projects/:id", requirePermission("projects"), adminUpdateProject);
router.delete("/projects/:id", requirePermission("projects"), adminDeleteProject);

// Categories
router.get("/categories", requirePermission("categories"), adminGetCategories);
router.post("/categories", requirePermission("categories"), adminCreateCategory);
router.put("/categories/:id", requirePermission("categories"), adminUpdateCategory);
router.delete("/categories/:id", requirePermission("categories"), adminDeleteCategory);

// Testimonials
router.get("/testimonials", requirePermission("testimonials"), adminGetTestimonials);
router.post("/testimonials", requirePermission("testimonials"), adminCreateTestimonial);
router.post("/testimonials/reorder", requirePermission("testimonials"), adminReorderTestimonials);
router.put("/testimonials/:id", requirePermission("testimonials"), adminUpdateTestimonial);
router.delete("/testimonials/:id", requirePermission("testimonials"), adminDeleteTestimonial);

// Impact Stats
router.get("/stats", requirePermission("stats"), adminGetStats);
router.post("/stats", requirePermission("stats"), adminCreateStat);
router.post("/stats/reorder", requirePermission("stats"), adminReorderStats);
router.put("/stats/:id", requirePermission("stats"), adminUpdateStat);
router.delete("/stats/:id", requirePermission("stats"), adminDeleteStat);

// Enquiries
router.get("/enquiries/export", requirePermission("enquiries"), adminExportCSV);
router.get("/enquiries", requirePermission("enquiries"), adminGetEnquiries);
router.put("/enquiries/:id", requirePermission("enquiries"), adminUpdateStatus);
router.delete("/enquiries/:id", requirePermission("enquiries"), adminDeleteEnquiry);

// Media Library
router.get("/media", requirePermission("media"), adminGetMedia);
router.post("/media/upload", requirePermission("media"), upload.single("file"), adminUploadMedia);
router.delete("/media/:id", requirePermission("media"), adminDeleteMedia);

// 3D Model Upload (GLB/GLTF, max 50 MB)
router.get("/media/models", requireMediaOrProjectPermission, adminGetModelAssets);
router.delete("/media/models/:id", requireMediaOrProjectPermission, adminDeleteModelAsset);

router.post(
  "/media/upload-model",
  requireMediaOrProjectPermission,
  upload3dModel.single("file"),
  async (req, res, next) => {
    if (!req.file) {
      return res.status(400).json({ success: false, message: "No file uploaded." });
    }

    try {
      const ext = path.extname(req.file.originalname || "").toLowerCase();
      const fd = await fs.promises.open(req.file.path, "r");
      const headerBuf = Buffer.alloc(512);
      const { bytesRead } = await fd.read(headerBuf, 0, 512, 0);
      await fd.close();
      const slice = headerBuf.subarray(0, bytesRead);

      const isValidGlb = ext === ".glb" && bytesRead >= 12 && slice.subarray(0, 4).toString("ascii") === "glTF";
      const trimmedHead = slice.toString("utf8").trimStart();
      const isValidGltf = ext === ".gltf" && trimmedHead.startsWith("{") && trimmedHead.includes('"asset"');

      if (!isValidGlb && !isValidGltf) {
        await fs.promises.unlink(req.file.path).catch(() => {});
        return res.status(400).json({
          success: false,
          message: "Invalid 3D model file content. Expected a valid .glb or .gltf file.",
        });
      }
    } catch (validationError) {
      await fs.promises.unlink(req.file.path).catch(() => {});
      return next(validationError);
    }

    let url = `/uploads/models/${encodeURIComponent(req.file.filename)}`;
    let storage = "local";
    let publicId = "";

    try {
      const CLOUDINARY_RAW_LIMIT = 10 * 1024 * 1024;
      if (isConfigured && req.file.size <= CLOUDINARY_RAW_LIMIT) {
        const result = await cloudinary.uploader.upload(req.file.path, {
          folder: "rcc_infrastructure/models",
          resource_type: "raw",
          public_id: path.basename(req.file.filename),
        });
        url = result.secure_url;
        publicId = result.public_id;
        storage = "cloudinary";
        await fs.promises.unlink(req.file.path).catch(() => {});
      } else if (mongoose.connection.readyState === 1 && mongoose.connection.db) {
        const bucket = new mongoose.mongo.GridFSBucket(mongoose.connection.db, {
          bucketName: "models",
        });
        const uploadStream = bucket.openUploadStream(req.file.filename, {
          contentType: req.file.mimetype || "model/gltf-binary",
          metadata: { originalname: req.file.originalname },
        });
        await new Promise((resolve, reject) => {
          fs.createReadStream(req.file.path)
            .pipe(uploadStream)
            .on("finish", resolve)
            .on("error", reject);
        });
        publicId = String(uploadStream.id);
        storage = "gridfs";
        await fs.promises.unlink(req.file.path).catch(() => {});
      }

      const asset = await ModelAsset.create({
        url,
        filename: req.file.originalname,
        public_id: publicId,
        storage,
        bytes: req.file.size,
      });
      return res.status(201).json({
        success: true,
        data: asset,
        url: asset.url,
        filename: asset.filename,
        bytes: asset.bytes,
        storage: asset.storage,
      });
    } catch (error) {
      try {
        await fs.promises.unlink(req.file.path);
      } catch (cleanupError) {
        if (cleanupError.code !== "ENOENT") {
          console.error("Could not remove a model file after its asset record failed to save.", cleanupError);
        }
      }
      return next(error);
    }
  }
);

// Site Settings
router.get("/settings", requirePermission("settings"), adminGetSettings);
router.put("/settings", requirePermission("settings"), adminUpdateSettings);

// Editable Content Sections (Home, About, Expertise, FAQs, Page Banners)
router.get("/content/:key", requirePermission("settings"), getContentByKey);
router.put("/content/:key", requirePermission("settings"), updateContentByKey);

export default router;
