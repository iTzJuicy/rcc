import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-jwt-secret-key-for-supertest";

const { default: app } = await import("../server.js");
const { verifyImageMagicBytes } = await import("../middleware/upload.js");
const { validateContentSection } = await import("../controllers/contentController.js");
const { invalidatePublicCache } = await import("../utils/publicCache.js");
const { default: User } = await import("../models/User.js");
const { default: Project } = await import("../models/Project.js");
const { default: Service } = await import("../models/Service.js");
const { default: Enquiry } = await import("../models/Enquiry.js");
const { default: Testimonial } = await import("../models/Testimonial.js");
const { default: Media } = await import("../models/Media.js");
const { default: SiteSetting } = await import("../models/SiteSetting.js");
const { default: ContentBlock } = await import("../models/ContentBlock.js");

function makeAdminToken(id = "507f1f77bcf86cd799439011", tokenVersion = 0) {
  return jwt.sign({ id, tokenVersion }, process.env.JWT_SECRET, { expiresIn: "1h" });
}

function makeQueryMock(rows) {
  const q = {
    select: () => q,
    sort: () => q,
    skip: () => q,
    limit: () => q,
    lean: async () => rows,
    then: (resolve, reject) => Promise.resolve(rows).then(resolve, reject),
  };
  return q;
}

describe("Upload magic-byte verification", () => {
  it("accepts valid JPEG, PNG, and WebP signatures and rejects spoofed text/SVG", () => {
    const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    const webp = Buffer.from("RIFF\x00\x00\x00\x00WEBP", "ascii");
    const spoofedSvg = Buffer.from("<svg><script>alert(1)</script></svg>");

    assert.equal(verifyImageMagicBytes(jpeg, "image/jpeg"), true);
    assert.equal(verifyImageMagicBytes(png, "image/png"), true);
    assert.equal(verifyImageMagicBytes(webp, "image/webp"), true);
    assert.equal(verifyImageMagicBytes(spoofedSvg, "image/png"), false);
    assert.equal(verifyImageMagicBytes(spoofedSvg, "image/jpeg"), false);
  });

  describe("Page SEO content validation", () => {
    it("accepts supported page metadata and rejects oversized or unknown settings", () => {
      assert.equal(
        validateContentSection("pageSeo", {
          about: {
            metaTitle: "About RCC Infrastructure",
            metaDescription: "Learn about our work.",
            ogImage: "/images/about.webp",
          },
        }),
        null
      );
      assert.match(
        validateContentSection("pageSeo", { about: { metaTitle: "x".repeat(71) } }),
        /metaTitle/
      );
      assert.match(
        validateContentSection("pageSeo", { unknown: { metaTitle: "Page title" } }),
        /not supported/
      );
    });
  });
});

describe("Backend publicCache synchronization", () => {
  it("caches public GET responses (MISS -> HIT) and clears on invalidation", async () => {
    invalidatePublicCache();
    const originalReady = Object.getOwnPropertyDescriptor(mongoose.connection, "readyState");
    const originalServiceFind = Service.find;
    Object.defineProperty(mongoose.connection, "readyState", { value: 1, configurable: true });
    Service.find = () => makeQueryMock([{ _id: "s1", title: "Civil Works", slug: "civil-works" }]);

    try {
      const first = await request(app).get("/api/public/services");
      assert.equal(first.status, 200);
      assert.equal(first.headers["x-cache"], "MISS");

      const second = await request(app).get("/api/public/services");
      assert.equal(second.status, 200);
      assert.equal(second.headers["x-cache"], "HIT");

      invalidatePublicCache();
      const third = await request(app).get("/api/public/services");
      assert.equal(third.status, 200);
      assert.equal(third.headers["x-cache"], "MISS");
    } finally {
      Service.find = originalServiceFind;
      if (originalReady) Object.defineProperty(mongoose.connection, "readyState", originalReady);
    }
  });
});

describe("Backend API security, RBAC, empty DB states, enquiries, and uploads", () => {
  const originalReadyStateDescriptor = Object.getOwnPropertyDescriptor(mongoose.connection, "readyState");
  const originalAdminFindById = User.findById;
  const originalProjectFind = Project.find;
  const originalProjectCountDocuments = Project.countDocuments;
  const originalProjectAggregate = Project.aggregate;
  const originalServiceFind = Service.find;
  const originalEnquiryCreate = Enquiry.create;

  beforeEach(() => {
    invalidatePublicCache();
    Object.defineProperty(mongoose.connection, "readyState", {
      value: 1,
      configurable: true,
    });
  });

  afterEach(() => {
    if (originalReadyStateDescriptor) {
      Object.defineProperty(mongoose.connection, "readyState", originalReadyStateDescriptor);
    }
    User.findById = originalAdminFindById;
    Project.find = originalProjectFind;
    Project.countDocuments = originalProjectCountDocuments;
    Project.aggregate = originalProjectAggregate;
    Service.find = originalServiceFind;
    Enquiry.create = originalEnquiryCreate;
    delete process.env.TURNSTILE_SECRET_KEY;
  });

  it("keeps /health available when the database is unavailable", async () => {
    Object.defineProperty(mongoose.connection, "readyState", { value: 0, configurable: true });
    const res = await request(app).get("/health");
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { status: "UP" });

    const uptime = await request(app).get("/api/uptime");
    assert.equal(uptime.status, 503);
    assert.equal(uptime.body.status, "unhealthy");
    assert.equal(uptime.body.database.status, "disconnected");
  });

  it("returns the monitoring response when the database is ready", async () => {
    const res = await request(app).get("/health");
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { status: "UP" });
  });

  it("rejects untrusted Origin headers with 403", async () => {
    const res = await request(app)
      .get("/api/public/projects")
      .set("Origin", "https://evil-attacker.example");
    assert.equal(res.status, 403);
  });

  it("enforces CSRF check on cookie-authenticated state-changing requests", async () => {
    const token = makeAdminToken();
    const res = await request(app)
      .post("/api/admin/projects")
      .set("Cookie", [`rcc_token=${token}`])
      .send({ title: "CSRF Test" });
    assert.equal(res.status, 403);
    assert.match(res.body.message, /CSRF/i);
  });

  it("rejects unauthenticated admin requests with 401", async () => {
    const res1 = await request(app).get("/api/admin/projects");
    const res2 = await request(app).get("/api/admin/content/about");
    assert.equal(res1.status, 401);
    assert.equal(res2.status, 401);
  });

  it("enforces RBAC permissions for admin users", async () => {
    const newEditor = new User({
      name: "Restricted editor",
      email: "restricted@example.test",
      password: "a-secure-test-password",
      role: "editor",
    });
    assert.equal(newEditor.permissions.projects, false);
    assert.equal(newEditor.permissions.enquiries, false);

    const token = makeAdminToken();
    User.findById = () => ({
      select: async () => ({
        _id: "507f1f77bcf86cd799439011",
        role: "editor",
        isActive: true,
        tokenVersion: 0,
        permissions: { projects: false, services: true },
      }),
    });

    const forbidden = await request(app)
      .get("/api/admin/projects")
      .set("Authorization", `Bearer ${token}`);
    assert.equal(forbidden.status, 403);

    User.findById = () => ({
      select: async () => ({
        _id: "507f1f77bcf86cd799439011",
        role: "editor",
        isActive: true,
        tokenVersion: 0,
        permissions: { services: true },
      }),
    });
    const missingPermission = await request(app)
      .get("/api/admin/projects")
      .set("Authorization", `Bearer ${token}`);
    assert.equal(missingPermission.status, 403);

    User.findById = () => ({
      select: async () => ({
        _id: "507f1f77bcf86cd799439011",
        role: "editor",
        isActive: true,
        tokenVersion: 0,
        permissions: { projects: true },
      }),
    });
    Project.countDocuments = async () => 1;
    Project.find = () => makeQueryMock([{ _id: "p1", title: "Authorized Project", slug: "authorized-project" }]);

    const allowed = await request(app)
      .get("/api/admin/projects")
      .set("Authorization", `Bearer ${token}`);
    assert.equal(allowed.status, 200);
    assert.equal(allowed.body.data[0].title, "Authorized Project");
  });

  it("does not return dashboard enquiry data to users without enquiry permission", async () => {
    const token = makeAdminToken();
    const originalEnquiryFind = Enquiry.find;
    const originalEnquiryCountDocuments = Enquiry.countDocuments;
    const originalServiceCountDocuments = Service.countDocuments;
    const originalTestimonialCountDocuments = Testimonial.countDocuments;
    const originalProjectFind = Project.find;
    const originalProjectCountDocuments = Project.countDocuments;
    let enquiryQueries = 0;

    User.findById = () => ({
      select: async () => ({
        _id: "507f1f77bcf86cd799439011",
        role: "editor",
        isActive: true,
        tokenVersion: 0,
        permissions: { projects: true, enquiries: false },
      }),
    });
    Enquiry.find = () => {
      enquiryQueries += 1;
      return makeQueryMock([{ name: "Private Client", email: "private@example.test" }]);
    };
    Enquiry.countDocuments = async () => {
      enquiryQueries += 1;
      return 1;
    };
    Service.countDocuments = async () => 2;
    Testimonial.countDocuments = async () => 3;
    Project.countDocuments = async () => 4;
    Project.find = () => makeQueryMock([]);

    try {
      const response = await request(app)
        .get("/api/admin/dashboard")
        .set("Authorization", `Bearer ${token}`);
      assert.equal(response.status, 200);
      assert.equal(response.body.data.permissions.enquiries, false);
      assert.deepEqual(response.body.data.recentEnquiries, []);
      assert.equal(response.body.data.stats.totalEnquiries, null);
      assert.equal(enquiryQueries, 0);
    } finally {
      Enquiry.find = originalEnquiryFind;
      Enquiry.countDocuments = originalEnquiryCountDocuments;
      Service.countDocuments = originalServiceCountDocuments;
      Testimonial.countDocuments = originalTestimonialCountDocuments;
      Project.find = originalProjectFind;
      Project.countDocuments = originalProjectCountDocuments;
    }
  });

  it("prevents deleting a media file referenced by a project", async () => {
    const token = makeAdminToken();
    const originals = {
      userFindById: User.findById,
      mediaFindById: Media.findById,
      mediaDelete: Media.findByIdAndDelete,
      projectFindOne: Project.findOne,
      serviceFindOne: Service.findOne,
      settingFindOne: SiteSetting.findOne,
      testimonialFindOne: Testimonial.findOne,
      contentBlockFind: ContentBlock.find,
    };
    let mediaDeleted = false;

    User.findById = () => ({
      select: async () => ({
        _id: "507f1f77bcf86cd799439011",
        role: "admin",
        isActive: true,
        tokenVersion: 0,
      }),
    });
    Media.findById = async () => ({ _id: "media-1", url: "/uploads/in-use.webp" });
    Media.findByIdAndDelete = async () => {
      mediaDeleted = true;
    };
    Project.findOne = () => ({ select: async () => ({ _id: "project-1" }) });
    Service.findOne = () => ({ select: async () => null });
    SiteSetting.findOne = () => ({ select: async () => null });
    Testimonial.findOne = () => ({ select: async () => null });
    ContentBlock.find = () => ({
      select: () => ({ lean: async () => [] }),
    });

    try {
      const response = await request(app)
        .delete("/api/admin/media/media-1")
        .set("Authorization", `Bearer ${token}`);
      assert.equal(response.status, 409);
      assert.match(response.body.message, /being used/i);
      assert.equal(mediaDeleted, false);
    } finally {
      User.findById = originals.userFindById;
      Media.findById = originals.mediaFindById;
      Media.findByIdAndDelete = originals.mediaDelete;
      Project.findOne = originals.projectFindOne;
      Service.findOne = originals.serviceFindOne;
      SiteSetting.findOne = originals.settingFindOne;
      Testimonial.findOne = originals.testimonialFindOne;
      ContentBlock.find = originals.contentBlockFind;
    }
  });

  it("returns empty arrays for empty DB states without fabricated fallback records", async () => {
    Project.countDocuments = async () => 0;
    const projectFilters = [];
    Project.aggregate = async (pipeline) => {
      projectFilters.push(pipeline[0].$match);
      return [];
    };
    Project.find = () => makeQueryMock([]);
    Service.find = () => makeQueryMock([]);

    const projRes = await request(app).get("/api/public/projects");
    const featuredRes = await request(app).get("/api/public/projects?featured=true");
    const currentProjectsRes = await request(app).get(
      "/api/public/projects?status=Ongoing,Completed",
    );
    const servRes = await request(app).get("/api/public/services");
    assert.equal(projRes.status, 200);
    assert.deepEqual(projRes.body.data, []);
    assert.equal(featuredRes.status, 200);
    assert.equal(currentProjectsRes.status, 200);
    assert.deepEqual(projectFilters, [
      {},
      { isFeatured: true },
      { status: { $in: [/^Ongoing$/i, /^Completed$/i] } },
    ]);
    assert.equal(servRes.status, 200);
    assert.deepEqual(servRes.body.data, []);
  });

  it("validates public enquiries, checks optional Turnstile, and saves without emailing", async () => {
    const badRes = await request(app)
      .post("/api/public/enquiries")
      .send({ name: "Ali", email: "not-an-email", message: "Hello world" });
    assert.equal(badRes.status, 400);

    process.env.TURNSTILE_SECRET_KEY = "dummy-secret";
    const missingTokenRes = await request(app)
      .post("/api/public/enquiries")
      .send({ name: "Alice", email: "alice@example.com", message: "Need a project quote." });
    assert.equal(missingTokenRes.status, 400);
    assert.match(missingTokenRes.body.message, /verification/i);

    delete process.env.TURNSTILE_SECRET_KEY;
    Enquiry.create = async (doc) => ({ _id: "enq_1", ...doc });
    const okRes = await request(app)
      .post("/api/public/enquiries")
      .send({ name: "Alice", email: "alice@example.com", message: "Need a project quote." });
    assert.equal(okRes.status, 201);
    assert.equal(okRes.body.success, true);
    assert.equal(okRes.body.data.id, "enq_1");
    assert.equal("notificationSent" in okRes.body, false);
  });

  it("rejects spoofed .glb uploads that lack the glTF binary header", async () => {
    const token = makeAdminToken();
    User.findById = () => ({
      select: async () => ({
        _id: "507f1f77bcf86cd799439011",
        role: "admin",
        isActive: true,
        tokenVersion: 0,
        permissions: { media: true, projects: true },
      }),
    });

    const res = await request(app)
      .post("/api/admin/media/upload-model")
      .set("Authorization", `Bearer ${token}`)
      .attach("file", Buffer.from("not-a-real-glb-binary"), {
        filename: "fake.glb",
        contentType: "model/gltf-binary",
      });
    assert.equal(res.status, 400);
    assert.match(res.body.message, /Invalid 3D model file content/i);
  });
});
