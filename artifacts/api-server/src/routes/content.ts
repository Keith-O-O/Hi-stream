import { Router, type IRouter } from "express";
import { db, contentTable, genresTable, contentGenresTable } from "@workspace/db";
import { eq, ilike, or, sql, desc, inArray } from "drizzle-orm";
import { authenticate } from "../middlewares/authenticate";
import { optionalAuthenticate } from "../middlewares/authenticate";
import { ListContentQueryParams, GetContentParams } from "@workspace/api-zod";

const router: IRouter = Router();

async function enrichContent(items: typeof contentTable.$inferSelect[]) {
  if (items.length === 0) return [];
  const ids = items.map(c => c.id);
  const genreLinks = await db
    .select({ contentId: contentGenresTable.contentId, name: genresTable.name })
    .from(contentGenresTable)
    .innerJoin(genresTable, eq(contentGenresTable.genreId, genresTable.id))
    .where(inArray(contentGenresTable.contentId, ids));

  const genreMap: Record<number, string[]> = {};
  for (const link of genreLinks) {
    if (!genreMap[link.contentId]) genreMap[link.contentId] = [];
    genreMap[link.contentId].push(link.name);
  }

  return items.map(c => ({
    id: c.id,
    title: c.title,
    description: c.description,
    type: c.type,
    genres: genreMap[c.id] ?? [],
    thumbnailUrl: c.thumbnailUrl,
    backdropUrl: c.backdropUrl,
    videoUrl: c.videoUrl ?? null,
    releaseYear: c.releaseYear,
    rating: c.rating,
    duration: c.duration ?? null,
    seasonCount: c.seasonCount ?? null,
    episodeCount: c.episodeCount ?? null,
    cast: c.cast ?? [],
    director: c.director ?? null,
    requiredTier: c.requiredTier,
    popularity: c.popularity,
  }));
}

router.get("/content", optionalAuthenticate, async (req, res): Promise<void> => {
  const params = ListContentQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const { search, genre, type, page = 1, limit = 20 } = params.data;
  const offset = (page - 1) * limit;

  let query = db.select().from(contentTable);
  const conditions = [];
  if (search) {
    conditions.push(or(ilike(contentTable.title, `%${search}%`), ilike(contentTable.description, `%${search}%`)));
  }
  if (type) {
    conditions.push(eq(contentTable.type, type));
  }

  let allItems = await db.select().from(contentTable)
    .where(conditions.length > 0 ? (conditions.length === 1 ? conditions[0] : sql`${conditions[0]} AND ${conditions[1]}`) : undefined)
    .orderBy(desc(contentTable.popularity))
    .limit(limit)
    .offset(offset);

  const totalResult = await db.select({ count: sql<number>`count(*)` }).from(contentTable)
    .where(conditions.length > 0 ? (conditions.length === 1 ? conditions[0] : sql`${conditions[0]} AND ${conditions[1]}`) : undefined);
  const total = totalResult[0]?.count ?? 0;

  if (genre) {
    const genreRecord = await db.select().from(genresTable).where(ilike(genresTable.name, genre)).limit(1);
    if (genreRecord.length > 0) {
      const links = await db.select({ contentId: contentGenresTable.contentId })
        .from(contentGenresTable)
        .where(eq(contentGenresTable.genreId, genreRecord[0].id));
      const contentIds = links.map(l => l.contentId);
      allItems = allItems.filter(c => contentIds.includes(c.id));
    } else {
      allItems = [];
    }
  }

  const enriched = await enrichContent(allItems);
  res.json({ items: enriched, total: Number(total), page, limit });
});

router.get("/content/featured", optionalAuthenticate, async (_req, res): Promise<void> => {
  const [item] = await db.select().from(contentTable).where(eq(contentTable.isFeatured, true)).limit(1);
  if (!item) {
    const [fallback] = await db.select().from(contentTable).orderBy(desc(contentTable.popularity)).limit(1);
    if (!fallback) { res.status(404).json({ error: "No content found" }); return; }
    const [enriched] = await enrichContent([fallback]);
    res.json(enriched);
    return;
  }
  const [enriched] = await enrichContent([item]);
  res.json(enriched);
});

router.get("/content/trending", optionalAuthenticate, async (_req, res): Promise<void> => {
  const items = await db.select().from(contentTable).orderBy(desc(contentTable.popularity)).limit(10);
  const enriched = await enrichContent(items);
  res.json(enriched);
});

router.get("/content/recommendations", authenticate, async (req, res): Promise<void> => {
  const items = await db.select().from(contentTable).orderBy(sql`RANDOM()`).limit(10);
  const enriched = await enrichContent(items);
  res.json(enriched);
});

router.get("/content/:id", optionalAuthenticate, async (req, res): Promise<void> => {
  const params = GetContentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [item] = await db.select().from(contentTable).where(eq(contentTable.id, params.data.id));
  if (!item) {
    res.status(404).json({ error: "Content not found" });
    return;
  }
  const [enriched] = await enrichContent([item]);
  const similar = await db.select().from(contentTable)
    .where(eq(contentTable.type, item.type))
    .orderBy(sql`RANDOM()`)
    .limit(6);
  const enrichedSimilar = await enrichContent(similar.filter(s => s.id !== item.id).slice(0, 5));
  res.json({ ...enriched, similarContent: enrichedSimilar });
});

router.put("/content/:id", authenticate, async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const { videoUrl, title, description, thumbnailUrl, backdropUrl, isFeatured } = req.body;
  const updates: Record<string, unknown> = {};
  if (videoUrl !== undefined) updates.videoUrl = videoUrl;
  if (title !== undefined) updates.title = title;
  if (description !== undefined) updates.description = description;
  if (thumbnailUrl !== undefined) updates.thumbnailUrl = thumbnailUrl;
  if (backdropUrl !== undefined) updates.backdropUrl = backdropUrl;
  if (isFeatured !== undefined) updates.isFeatured = isFeatured;
  if (Object.keys(updates).length === 0) { res.status(400).json({ error: "No fields to update" }); return; }
  const [updated] = await db.update(contentTable).set(updates).where(eq(contentTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "Content not found" }); return; }
  const [enriched] = await enrichContent([updated]);
  res.json(enriched);
});

router.get("/genres", async (_req, res): Promise<void> => {
  const genres = await db.select().from(genresTable).orderBy(genresTable.name);
  res.json(genres);
});

router.get("/stats/catalog", async (_req, res): Promise<void> => {
  const [movies] = await db.select({ count: sql<number>`count(*)` }).from(contentTable).where(eq(contentTable.type, "movie"));
  const [series] = await db.select({ count: sql<number>`count(*)` }).from(contentTable).where(eq(contentTable.type, "series"));
  const [genreCount] = await db.select({ count: sql<number>`count(*)` }).from(genresTable);

  const genreStats = await db
    .select({ genre: genresTable.name, count: sql<number>`count(*)` })
    .from(contentGenresTable)
    .innerJoin(genresTable, eq(contentGenresTable.genreId, genresTable.id))
    .groupBy(genresTable.name)
    .orderBy(desc(sql`count(*)`));

  res.json({
    totalMovies: Number(movies?.count ?? 0),
    totalSeries: Number(series?.count ?? 0),
    totalGenres: Number(genreCount?.count ?? 0),
    totalContent: Number(movies?.count ?? 0) + Number(series?.count ?? 0),
    byGenre: genreStats.map(g => ({ genre: g.genre, count: Number(g.count) })),
  });
});

export default router;
