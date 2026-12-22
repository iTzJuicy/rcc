import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-jwt-secret-key-for-supertest";

const { default: app } = await import("../server.js");
const { verifyImageMagicBytes } = await import("../middleware/upload.js");
const { default: User } = await import("../models/User.js");
const { default: Enquiry } = await import("../models/Enquiry.js");

function signToken(payload, expiresIn = "1h") {
  return jwt.sign(payload, process.env.JWT_SECRET, { expiresIn });
}

describe("Security, auth lifecycle, RBAC sweep, enquiry & upload hardening", () => {
  const originalReadyStateDesc = Object.getOwnPropertyDescriptor(mongoose.connection, "readyState");
  const originalUserFindById = User.findById;
  const originalUserFindOne = User.findOne;
  const originalEnquiryCreate = Enquiry.create;

  beforeEach(() => {
    Object.defineProperty(mongoose.connection, "readyState", {
      value: 1,
      configurable: true,
    });
  });

  afterEach(() => {
    if (originalReadyStateDesc) {
      Object.defineProperty(mongoose.connection, "readyState", originalReadyStateDesc);
    }
    User.findById = originalUserFindById;
    User.findOne = originalUserFindOne;
    Enquiry.create = originalEnquiryCreate;
  });

  it("rejects every core /api/admin route with 401 when unauthenticated, invalid, or expired", async () => {
    const routes = [
      ["get", "/api/admin/dashboard"],
      ["get", "/api/admin/projects"],
      ["post", "/api/admin/projects"],
      ["get", "/api/admin/services"],
      ["post", "/api/admin/services"],
      ["get", "/api/admin/categories"],
      ["get", "/api/admin/testimonials"],
      ["get", "/api/admin/stats"],
      ["get", "/api/admin/enquiries"],
      ["get", "/api/admin/enquiries/export"],
      ["get", "/api/admin/media"],
      ["post", "/api/admin/media/upload"],
      ["get", "/api/admin/media/models"],
      ["post", "/api/admin/media/upload-model"],
      ["get", "/api/admin/settings"],
      ["get", "/api/admin/content/home"],
    ];

    const expiredToken = signToken({ id: "507f1f77bcf86cd799439011", tokenVersion: 0 }, "-1s");

    for (const [method, url] of routes) {
      const noToken = await request(app)[method](url);
      assert.equal(noToken.status, 401, `${method.toUpperCase()} ${url} without token must be 401`);

      const badToken = await request(app)[method](url).set("Authorization", "Bearer not-a-valid-jwt");
      assert.equal(badToken.status, 401, `${method.toUpperCase()} ${url} with bad token must be 401`);

      const expToken = await request(app)[method](url).set("Authorization", `Bearer ${expiredToken}`);
      assert.equal(expToken.status, 401, `${method.toUpperCase()} ${url} with expired token must be 401`);
    }
  });

  it("returns 403 across permissioned /api/admin routes for editor with no grants", async () => {
    const token = signToken({ id: "507f1f77bcf86cd799439012", tokenVersion: 0 });
    User.findById = () => ({
      select: () => ({
        lean: async () => ({
          _id: "507f1f77bcf86cd799439012",
          role: "editor",
          tokenVersion: 0,
          permissions: {},
        }),
      }),
    });

    const restricted = [
      ["get", "/api/admin/projects"],
      ["get", "/api/admin/services"],
      ["get", "/api/admin/categories"],
      ["get", "/api/admin/testimonials"],
      ["get", "/api/admin/stats"],
      ["get", "/api/admin/enquiries"],
      ["get", "/api/admin/media"],
      ["post", "/api/admin/media/upload"],
      ["get", "/api/admin/media/models"],
      ["post", "/api/admin/media/upload-model"],
      ["get", "/api/admin/settings"],
      ["get", "/api/admin/content/home"],
    ];

    for (const [method, url] of restricted) {
      const res = await request(app)[method](url).set("Authorization", `Bearer ${token}`);
      assert.equal(res.status, 403, `${method.toUpperCase()} ${url} must return 403 for zero-grant editor`);
    }
  });

  it("handles login validation, wrong password, cookie flags, profile, tokenVersion mismatch, and logout", async () => {
    const emptyRes = await request(app).post("/api/auth/login").send({});
    assert.equal(emptyRes.status, 400);

    User.findOne = async () => ({
      _id: "507f1f77bcf86cd799439011",
      name: "Admin",
      email: "admin@example.com",
      role: "admin",
      tokenVersion: 1,
      permissions: { projects: true },
      comparePassword: async (pw) => pw === "CorrectPassword123!",
      save: async () => {},
    });

    const wrongRes = await request(app)
      .post("/api/auth/login")
      .send({ email: "admin@example.com", password: "wrong" });
    assert.equal(wrongRes.status, 401);

    const okRes = await request(app)
      .post("/api/auth/login")
      .send({ email: "admin@example.com", password: "CorrectPassword123!" });
    assert.equal(okRes.status, 200);
    assert.equal(typeof okRes.body.token, "string");
    const cookies = okRes.headers["set-cookie"] || [];
    assert.ok(cookies.some((c) => c.startsWith("rcc_token=") && /HttpOnly/i.test(c)));

    const staleToken = signToken({ id: "507f1f77bcf86cd799439011", tokenVersion: 0 });
    User.findById = () => ({
      select: () => ({
        lean: async () => ({
          _id: "507f1f77bcf86cd799439011",
          role: "admin",
          tokenVersion: 1,
          permissions: {},
        }),
      }),
    });
    const invalidatedRes = await request(app)
      .get("/api/auth/profile")
      .set("Authorization", `Bearer ${staleToken}`);
    assert.equal(invalidatedRes.status, 401);
    assert.match(invalidatedRes.body.message, /password was changed/i);

    const profileRes = await request(app)
      .get("/api/auth/profile")
      .set("Authorization", `Bearer ${okRes.body.token}`);
    assert.equal(profileRes.status, 200);
    assert.equal(profileRes.body.data.role, "admin");

    const logoutRes = await request(app).post("/api/auth/logout");
    assert.equal(logoutRes.status, 200);
  });

  it("blocks enquiry honeypot, NoSQL injection objects, arrays, and oversized fields", async () => {
    let dbCalled = false;
    Enquiry.create = async () => {
      dbCalled = true;
      return { _id: "should-not-create" };
    };

    const honeypotRes = await request(app)
      .post("/api/public/enquiries")
      .send({ name: "Bot", email: "bot@example.com", message: "Spam", _gotcha: "gotcha" });
    assert.equal(honeypotRes.status, 200);
    assert.equal(dbCalled, false);

    const nosqlRes = await request(app)
      .post("/api/public/enquiries")
      .send({ name: { $gt: "" }, email: "a@b.com", message: "hello" });
    assert.equal(nosqlRes.status, 400);

    const arrayRes = await request(app).post("/api/public/enquiries").send(["bad"]);
    assert.equal(arrayRes.status, 400);

    const oversizeRes = await request(app)
      .post("/api/public/enquiries")
      .send({ name: "Alice", email: "alice@example.com", message: "x".repeat(5000) });
    assert.equal(oversizeRes.status, 400);
  });

  it("rejects disguised executable and malicious SVG payloads during image signature check", () => {
    const fakeExeAsJpg = Buffer.from("MZ\x90\x00\x03\x00\x00\x00this-is-an-exe");
    assert.equal(verifyImageMagicBytes(fakeExeAsJpg, "image/jpeg"), false);

    const svgAsPng = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
    assert.equal(verifyImageMagicBytes(svgAsPng, "image/png"), false);

    const validJpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]);
    assert.equal(verifyImageMagicBytes(validJpeg, "image/jpeg"), true);
  });
});
