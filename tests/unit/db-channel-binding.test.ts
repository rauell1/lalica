import { beforeEach, describe, expect, it, vi } from "vitest";

const postgresMock = vi.hoisted(() => vi.fn(() => ({ options: { parsers: {}, serializers: {} } })));
vi.mock("postgres", () => ({ default: postgresMock }));

// Neon's connection strings carry channel_binding=require. postgres.js 4
// enforces it, and Cloudflare Workers cannot satisfy it, so every query failed.
const NEON_URL =
  "postgresql://user:pass@ep-example.neon.tech/db?sslmode=require&channel_binding=require";

describe("database clients on Cloudflare Workers", () => {
  beforeEach(() => {
    vi.resetModules();
    postgresMock.mockClear();
    vi.stubEnv("DATABASE_URL", NEON_URL);
    vi.stubEnv("APP_DATABASE_URL", NEON_URL);
  });

  it.each(["getDb", "getPublicDb"] as const)(
    "%s does not insist on channel binding",
    async (name) => {
      const db = await import("@/lib/db");
      db[name]();
      expect(postgresMock).toHaveBeenCalledWith(
        NEON_URL,
        expect.objectContaining({ channel_binding: "prefer" }),
      );
    },
  );
});
