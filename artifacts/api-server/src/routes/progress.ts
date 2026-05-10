import { Router, type IRouter } from "express";
import { db, progressTable, contentTable, genresTable, contentGenresTable } from "@workspace/db";
import { eq, and, inArray } from "drizzle-orm";
import { authenticate } from "../middlewares/authenticate";
import { GetProgressQueryParams, FetchContentProgressParams, UpdateProgressParams, UpdateProgressBody } from "@workspace/api-zod";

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

router.get("/progress", authenticate, async (req, res): Promise<void> => {
  const params = GetProgressQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const entries = await db.select().from(progressTable).where(eq(progressTable.profileId, params.data.profileId));
  if (entries.length === 0) { res.json([]); return; }
  const contentIds = entries.map(e => e.contentId);
  const contents = await db.select().from(contentTable).where(inArray(contentTable.id, contentIds));
  const enriched = await enrichContent(contents);
  const contentMap = Object.fromEntries(enriched.map(c => [c.id, c]));
  res.json(entries.map(e => ({
    id: e.id,
    profileId: e.profileId,
    contentId: e.contentId,
    position: e.position,
    duration: e.duration,
    completed: e.completed,
    updatedAt: e.updatedAt.toISOString(),
    content: contentMap[e.contentId],
  })));
});

router.get("/progress/:contentId", authenticate, async (req, res): Promise<void> => {
  const params = FetchContentProgressParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const profileId = Number(req.query.profileId);
  const [entry] = await db.select().from(progressTable)
    .where(and(eq(progressTable.contentId, params.data.contentId), eq(progressTable.profileId, profileId)));
  if (!entry) {
    res.status(404).json({ error: "No progress found" });
    return;
  }
  const [content] = await db.select().from(contentTable).where(eq(contentTable.id, params.data.contentId));
  const [enriched] = await enrichContent([content]);
  res.json({
    id: entry.id,
    profileId: entry.profileId,
    contentId: entry.contentId,
    position: entry.position,
    duration: entry.duration,
    completed: entry.completed,
    updatedAt: entry.updatedAt.toISOString(),
    content: enriched,
  });
});

router.put("/progress/:contentId", authenticate, async (req, res): Promise<void> => {
  const params = UpdateProgressParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const body = UpdateProgressBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const { profileId, position, duration, completed } = body.data;
  const existing = await db.select().from(progressTable)
    .where(and(eq(progressTable.contentId, params.data.contentId), eq(progressTable.profileId, profileId)));

  let entry;
  if (existing.length > 0) {
    [entry] = await db.update(progressTable)
      .set({ position, duration, completed: completed ?? (duration > 0 && position / duration > 0.9) })
      .where(eq(progressTable.id, existing[0].id))
      .returning();
  } else {
    [entry] = await db.insert(progressTable)
      .values({ profileId, contentId: params.data.contentId, position, duration, completed: completed ?? false })
      .returning();
  }

  const [content] = await db.select().from(contentTable).where(eq(contentTable.id, params.data.contentId));
  const [enriched] = await enrichContent([content]);
  res.json({
    id: entry.id,
    profileId: entry.profileId,
    contentId: entry.contentId,
    position: entry.position,
    duration: entry.duration,
    completed: entry.completed,
    updatedAt: entry.updatedAt.toISOString(),
    content: enriched,
  });
});

export default router;
