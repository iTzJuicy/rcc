import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-jwt-secret-key-for-supertest";

const { default: app } = await import("../server.js");
const { invalidatePublicCache } = await import("../utils/publicCache.js");
const { default: User } = await import("../models/User.js");
const { default: Project } = await import("../models/Project.js");
const { default: Service } = await import("../models/Service.js");
const { default: ModelAsset } = await import("../models/ModelAsset.js");
const { default: ContentBlock } = await import("../models/ContentBlock.js");

function makeToken() {
  return jwt.sign({ id: "507f1f77bcf86cd799439011", tokenVersion: 0 }, process.env.JWT_SECRET, {
    expiresIn: "1h",
  });
}

function queryMock(rows) {
  const q = {
    select: () => q,
    sort: () => q,
    skip: () => q,
    limit: () => q,
    lean: async () => rows,
    then: (res, rej) => Promise.resolve(rows).then(res, rej),
  };
  return q;
}

describe("Controller coverage: sitemap, model assets, projects, services, content", () => {
  const origReadyState = Object.getOwnPropertyDescriptor(mongoose.connection, "readyState");
  const origUserFindById = User.findById;
  const origProjectFind = Project.find;
  const origProjectFindOne = Project.findOne;
  const origProjectFindByIdAndUpdate = Project.findByIdAndUpdate;
  const origProjectFindByIdAndDelete = Project.findByIdAndDelete;
  const origProjectCount = Project.countDocuments;
  const origServiceFind = Service.find;
  const origServiceFindOne = Service.findOne;
  const origServiceFindByIdAndDelete = Service.findByIdAndDelete;
  const origModelFindById = ModelAsset.findById;
  const origContentFind = ContentBlock.find;
  const origContentFindOne = ContentBlock.findOne;
  const origContentFindOneAndUpdate = ContentBlock.findOneAndUpdate;

  beforeEach(() => {
    invalidatePublicCache();
    Object.defineProperty(mongoose.connection, "readyState", { value: 1, configurable: true });
    User.findById = () => ({
      select: () => ({
        lean: async () => ({
          _id: "507f1f77bcf86cd799439011",
          role: "admin",
          tokenVersion: 0,
          permissions: { projects: true, services: true, settings: true, media: true },
        }),
      }),
    });
  });

  afterEach(() => {
    if (origReadyState) Object.defineProperty(mongoose.connection, "readyState", origReadyState);
    User.findById = origUserFindById;
    Project.find = origProjectFind;
    Project.findOne = origProjectFindOne;
    Project.findByIdAndUpdate = origProjectFindByIdAndUpdate;
    Project.findByIdAndDelete = origProjectFindByIdAndDelete;
    Project.countDocuments = origProjectCount;
    Service.find = origServiceFind;
    Service.findOne = origServiceFindOne;
    Service.findByIdAndDelete = origServiceFindByIdAndDelete;
    ModelAsset.findById = origModelFindById;
    ContentBlock.find = origContentFind;
    ContentBlock.findOne = origContentFindOne;
    ContentBlock.findOneAndUpdate = origContentFindOneAndUpdate;
  });

  it("generates dynamic sitemap XML with services and projects", async () => {
    Service.find = () =>
      queryMock([{ slug: "residential-construction", updatedAt: new Date("2026-12-01") }]);
    Project.find = () =>
      queryMock([{ slug: "capital-square-natekal", updatedAt: new Date("2026-12-10") }]);

    const res = await request(app).get("/api/public/sitemap.xml");
    assert.equal(res.status, 200);
    assert.match(res.headers["content-type"], /xml/i);
    assert.match(res.text, /\/services\/residential-construction/);
    assert.match(res.text, /\/projects\/capital-square-natekal/);
    assert.match(res.text, /<urlset/);
  });

  it("returns 404 for unknown project/service slugs and 409 when deleting a linked 3D model", async () => {
    Project.findOne = () => queryMock(null);
    const pRes = await request(app).get("/api/public/projects/does-not-exist");
    assert.equal(pRes.status, 404);

    Service.findOne = () => queryMock(null);
    const sRes = await request(app).get("/api/public/services/does-not-exist");
    assert.equal(sRes.status, 404);

    const token = makeToken();
    ModelAsset.findById = async () => ({
      _id: "m1",
      url: "https://res.cloudinary.com/demo/raw/upload/house.glb",
      storage: "cloudinary",
    });
    Project.findOne = () => ({ select: async () => ({ _id: "p1", title: "Demo Villa" }) });
    const delRes = await request(app)
      .delete("/api/admin/media/models/m1")
      .set("Authorization", `Bearer ${token}`);
    assert.equal(delRes.status, 409);
    assert.match(delRes.body.message, /Demo Villa/);

    ModelAsset.findById = async () => null;
    const missRes = await request(app)
      .delete("/api/admin/media/models/missing")
      .set("Authorization", `Bearer ${token}`);
    assert.equal(missRes.status, 404);
  });

  it("supports admin project/service update/delete 404 handling and public content retrieval", async () => {
    const token = makeToken();
    Project.findByIdAndUpdate = async () => null;
    const updMiss = await request(app)
      .put("/api/admin/projects/507f1f77bcf86cd799439099")
      .set("Authorization", `Bearer ${token}`)
      .send({ title: "Updated" });
    assert.equal(updMiss.status, 404);

    Project.findByIdAndDelete = async () => null;
    const delMiss = await request(app)
      .delete("/api/admin/projects/507f1f77bcf86cd799439099")
      .set("Authorization", `Bearer ${token}`);
    assert.equal(delMiss.status, 404);

    Service.findByIdAndDelete = async () => ({ _id: "s1", title: "Removed Service" });
    const delSvc = await request(app)
      .delete("/api/admin/services/507f1f77bcf86cd799439099")
      .set("Authorization", `Bearer ${token}`);
    assert.equal(delSvc.status, 200);

    ContentBlock.find = () => queryMock([{ key: "home", data: { heroHeading: "Build Better" } }]);
    const contentRes = await request(app).get("/api/public/content");
    assert.equal(contentRes.status, 200);
    assert.equal(contentRes.body.data.home.heroHeading, "Build Better");

    ContentBlock.findOne = async () => ({ key: "about", data: { title: "About RCC" } });
    const aboutRes = await request(app).get("/api/public/content/about");
    assert.equal(aboutRes.status, 200);
    assert.equal(aboutRes.body.data.title, "About RCC");

    ContentBlock.findOneAndUpdate = async () => ({ key: "home", data: { heroHeading: "New" } });
    const badKeyRes = await request(app)
      .put("/api/admin/content/unknown-section")
      .set("Authorization", `Bearer ${token}`)
      .send({ title: "x" });
    assert.equal(badKeyRes.status, 400);
  });
});
