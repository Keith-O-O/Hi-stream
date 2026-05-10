import { Router, type IRouter } from "express";
import { db, watchlistTable, contentTable, genresTable, contentGenresTable } from "@workspace/db";
import { eq, and, inArray } from "drizzle-orm";
import { authenticate } from "../middlewares/authenticate";
import { GetWatchlistQueryParams, AddToWatchlistBody, DeleteWatchlistItemParams } from "@workspace/api-zod";
import { sql } from "drizzle-orm";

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

router.get("/watchlist", authenticate, async (req, res): Promise<void> => {
  const params = GetWatchlistQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const entries = await db.select().from(watchlistTable).where(eq(watchlistTable.profileId, params.data.profileId));
  if (entries.length === 0) { res.json([]); return; }
  const contentIds = entries.map(e => e.contentId);
  const contents = await db.select().from(contentTable).where(inArray(contentTable.id, contentIds));
  const enriched = await enrichContent(contents);
  const contentMap = Object.fromEntries(enriched.map(c => [c.id, c]));
  res.json(entries.map(e => ({
    id: e.id,
    profileId: e.profileId,
    contentId: e.contentId,
    content: contentMap[e.contentId],
    addedAt: e.addedAt.toISOString(),
  })));
});

router.post("/watchlist", authenticate, async (req, res): Promise<void> => {
  const parsed = AddToWatchlistBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { profileId, contentId } = parsed.data;
  const existing = await db.select().from(watchlistTable)
    .where(and(eq(watchlistTable.profileId, profileId), eq(watchlistTable.contentId, contentId)));
  if (existing.length > 0) {
    const [content] = await db.select().from(contentTable).where(eq(contentTable.id, contentId));
    const [enriched] = await enrichContent([content]);
    res.status(201).json({ id: existing[0].id, profileId, contentId, content: enriched, addedAt: existing[0].addedAt.toISOString() });
    return;
  }
  const [entry] = await db.insert(watchlistTable).values({ profileId, contentId }).returning();
  const [content] = await db.select().from(contentTable).where(eq(contentTable.id, contentId));
  const [enriched] = await enrichContent([content]);
  res.status(201).json({
    id: entry.id,
    profileId: entry.profileId,
    contentId: entry.contentId,
    content: enriched,
    addedAt: entry.addedAt.toISOString(),
  });
});

router.delete("/watchlist/:contentId", authenticate, async (req, res): Promise<void> => {
  const params = DeleteWatchlistItemParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const profileId = Number(req.query.profileId);
  await db.delete(watchlistTable).where(
    and(eq(watchlistTable.contentId, params.data.contentId), eq(watchlistTable.profileId, profileId))
  );
  res.sendStatus(204);
});

export default router;
