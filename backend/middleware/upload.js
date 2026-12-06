import multer from "multer";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import { cloudinary, isConfigured } from "../config/cloudinary.js";

// Local storage fallback directory
const uploadDir = path.resolve("public/uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const MIME_MAP = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};

export function verifyImageMagicBytes(buffer, mimeType) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return false;

  switch (mimeType) {
    case "image/jpeg":
      return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    case "image/png":
      return (
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47 &&
        buffer[4] === 0x0d &&
        buffer[5] === 0x0a &&
        buffer[6] === 0x1a &&
        buffer[7] === 0x0a
      );
    case "image/webp":
      return (
        buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
        buffer.subarray(8, 12).toString("ascii") === "WEBP"
      );
    case "image/avif": {
      if (buffer.subarray(4, 8).toString("ascii") !== "ftyp") return false;
      const brand = buffer.subarray(8, 12).toString("ascii");
      return brand === "avif" || brand === "avis" || brand === "mif1";
    }
    default:
      return false;
  }
}

const storage = multer.memoryStorage();

function fileFilter(req, file, cb) {
  // SVG disallowed to prevent stored XSS attacks
  if (MIME_MAP[file.mimetype]) {
    cb(null, true);
  } else {
    const error = new Error(
      "Invalid file format. Only JPEG, PNG, WebP, and AVIF images are permitted."
    );
    error.status = 400;
    cb(error, false);
  }
}

export const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB limit
  fileFilter,
});

async function saveLocalUpload(fileBuffer, safeExt, sanitizedTitle) {
  const uniqueName = `${crypto.randomUUID()}.${safeExt}`;
  const localPath = path.join(uploadDir, uniqueName);

  await fs.promises.writeFile(localPath, fileBuffer);

  return {
    url: `/uploads/${uniqueName}`,
    public_id: uniqueName,
    filename: `${sanitizedTitle}.${safeExt}`,
    format: safeExt,
    bytes: fileBuffer.length,
    width: 0,
    height: 0,
  };
}

function uploadToCloudinary(fileBuffer, sanitizedTitle) {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: "rcc_infrastructure",
        format: "webp",
        resource_type: "image",
        transformation: [{ quality: "auto:good" }, { fetch_format: "auto" }],
      },
      (error, result) => {
        if (error) return reject(error);
        resolve({
          url: result.secure_url,
          public_id: result.public_id,
          filename: `${sanitizedTitle}.webp`,
          format: "webp",
          bytes: result.bytes,
          width: result.width,
          height: result.height,
        });
      }
    );
    uploadStream.end(fileBuffer);
  });
}

/**
 * Safe upload processor that uploads to Cloudinary or generates a safe random filename locally
 */
export async function processUpload(fileBuffer, originalName, mimeType) {
  if (!verifyImageMagicBytes(fileBuffer, mimeType)) {
    const error = new Error(
      "Uploaded file signature does not match an allowed image format (JPEG, PNG, WebP, or AVIF)."
    );
    error.status = 400;
    throw error;
  }

  const safeExt = MIME_MAP[mimeType] || "webp";
  const sanitizedTitle = path.basename(originalName, path.extname(originalName))
    .replace(/[^a-zA-Z0-9_-]/g, "_")
    .slice(0, 50);

  if (isConfigured) {
    try {
      return await uploadToCloudinary(fileBuffer, sanitizedTitle);
    } catch (error) {
      console.warn(`[Storage] Cloudinary upload failed (${error.http_code || error.message}); retrying once.`);
      try {
        return await uploadToCloudinary(fileBuffer, sanitizedTitle);
      } catch (retryError) {
        console.warn(
          `[Storage] Cloudinary retry failed (${retryError.http_code || retryError.message}); using local upload fallback.`
        );
      }
    }
  }

  // Safe local fallback (random UUID, strict safe extension)
  return saveLocalUpload(fileBuffer, safeExt, sanitizedTitle);
}

export default upload;
