import type { MetadataRoute } from "next";

import { listPublishedCached, countPublishedCached } from "@/lib/content/cache";
import { getServerEnv } from "@/lib/env";

export const dynamic = "force-dynamic";

/**
 * Sitemap with only substantive published pages. Drafts, previews, admin
 * pages, and empty collection indexes are excluded. Unpublished content is
 * additionally protected by server side access control, so exclusion here
 * is about search engines, not security.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const env = getServerEnv();

  // A failed content read drops only that section, so search engines always
  // get the fixed pages instead of a 500 for the whole sitemap.
  const safe = async <T,>(read: () => Promise<T>, fallback: T): Promise<T> => {
    try {
      return await read();
    } catch {
      return fallback;
    }
  };
  const [services, projects, csrStories, news, projectCount, csrCount, newsCount] =
    await Promise.all([
      safe(() => listPublishedCached("service"), []),
      safe(() => listPublishedCached("project"), []),
      safe(() => listPublishedCached("csr_story"), []),
      safe(() => listPublishedCached("news"), []),
      safe(() => countPublishedCached("project"), 0),
      safe(() => countPublishedCached("csr_story"), 0),
      safe(() => countPublishedCached("news"), 0),
    ]);

  const staticEntries = ["", "/about", "/services", "/contact", "/privacy"].map(
    (path) => ({
      url: `${env.appUrl}${path}`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: path === "" ? 1 : 0.7,
    }),
  );

  const contentEntries: MetadataRoute.Sitemap = [];
  const addSection = (
    base: string,
    rows: { slug: string; publishedAt: Date | null }[],
    count: number,
    priority: number,
  ) => {
    if (count === 0) return;
    contentEntries.push({
      url: `${env.appUrl}${base}`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority,
    });
    for (const row of rows) {
      contentEntries.push({
        url: `${env.appUrl}${base}/${row.slug}`,
        lastModified: row.publishedAt ?? new Date(),
        changeFrequency: "monthly",
        priority: 0.6,
      });
    }
  };

  addSection("/projects", projects, projectCount, 0.8);
  addSection("/csr", csrStories, csrCount, 0.8);
  addSection("/news", news, newsCount, 0.8);
  addSection("/services", services, services.length, 0.8);

  return [...staticEntries, ...contentEntries];
}
