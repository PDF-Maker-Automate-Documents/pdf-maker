import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { MongoMemoryServer } from "mongodb-memory-server";
import { connectMongo, createMongoRepositories, disconnectMongo } from "./index.js";

describe("mongo repositories", () => {
  let mongod: MongoMemoryServer;

  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    await connectMongo(mongod.getUri());
  });

  afterAll(async () => {
    await disconnectMongo();
    await mongod.stop();
  });

  it("creates and finds a user and template", async () => {
    const repos = createMongoRepositories();
    const user = await repos.users.create({
      email: "ada@example.com",
      passwordHash: "hash",
      name: "Ada",
    });
    expect(await repos.users.findByEmail("ada@example.com")).toMatchObject({ id: user.id });

    const template = await repos.templates.create({
      userId: user.id,
      type: "html",
      name: "Invoice",
      html: {
        bodyHtml: "<p>{{ name }}</p>",
        headerHtml: "",
        footerHtml: "",
        css: "",
        sampleData: { name: "Ada" },
        settings: {
          pageSize: "A4",
          orientation: "portrait",
          customWidth: "210mm",
          customHeight: "297mm",
          marginTop: 10,
          marginRight: 10,
          marginBottom: 10,
          marginLeft: 10,
          marginUnit: "mm",
          printBackground: true,
          displayHeaderFooter: false,
          textDirection: "ltr",
        },
      },
    });
    expect(await repos.templates.findById(template.id, user.id)).toMatchObject({ name: "Invoice" });
  });
});
