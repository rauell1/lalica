import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/content/cache", () => ({
  listPublishedCached: vi.fn(async () => {
    throw new Error("database unavailable");
  }),
  countPublishedCached: vi.fn(async () => {
    throw new Error("database unavailable");
  }),
}));
vi.mock("@/lib/env", () => ({ getServerEnv: () => ({ appUrl: "https://lalica.example" }) }));

import sitemap from "@/app/sitemap";

describe("sitemap", () => {
  it("still lists the fixed pages when content reads fail", async () => {
    const urls = (await sitemap()).map((entry) => entry.url);
    expect(urls).toEqual([
      "https://lalica.example",
      "https://lalica.example/about",
      "https://lalica.example/services",
      "https://lalica.example/contact",
      "https://lalica.example/privacy",
    ]);
  });
});
