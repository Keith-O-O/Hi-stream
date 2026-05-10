import { Router, type IRouter } from "express";
import { db, profilesTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { authenticate } from "../middlewares/authenticate";
import { CreateProfileBody, UpdateProfileBody, UpdateProfileParams, DeleteProfileParams } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/profiles", authenticate, async (req, res): Promise<void> => {
  const profiles = await db.select().from(profilesTable).where(eq(profilesTable.userId, req.user!.userId));
  res.json(profiles.map(p => ({
    id: p.id,
    userId: p.userId,
    name: p.name,
    isKids: p.isKids,
    avatarUrl: p.avatarUrl ?? null,
    language: p.language,
  })));
});

router.post("/profiles", authenticate, async (req, res): Promise<void> => {
  const parsed = CreateProfileBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const existing = await db.select().from(profilesTable).where(eq(profilesTable.userId, req.user!.userId));
  if (existing.length >= 5) {
    res.status(400).json({ error: "Maximum of 5 profiles allowed" });
    return;
  }
  const [profile] = await db.insert(profilesTable).values({
    userId: req.user!.userId,
    name: parsed.data.name,
    isKids: parsed.data.isKids,
    avatarUrl: parsed.data.avatarUrl ?? null,
    language: parsed.data.language,
  }).returning();
  res.status(201).json({
    id: profile.id,
    userId: profile.userId,
    name: profile.name,
    isKids: profile.isKids,
    avatarUrl: profile.avatarUrl ?? null,
    language: profile.language,
  });
});

router.put("/profiles/:id", authenticate, async (req, res): Promise<void> => {
  const params = UpdateProfileParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const body = UpdateProfileBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const [profile] = await db.update(profilesTable)
    .set({ name: body.data.name, isKids: body.data.isKids, avatarUrl: body.data.avatarUrl ?? null, language: body.data.language })
    .where(and(eq(profilesTable.id, params.data.id), eq(profilesTable.userId, req.user!.userId)))
    .returning();
  if (!profile) {
    res.status(404).json({ error: "Profile not found" });
    return;
  }
  res.json({
    id: profile.id,
    userId: profile.userId,
    name: profile.name,
    isKids: profile.isKids,
    avatarUrl: profile.avatarUrl ?? null,
    language: profile.language,
  });
});

router.delete("/profiles/:id", authenticate, async (req, res): Promise<void> => {
  const params = DeleteProfileParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  // Don't allow deleting the last profile
  const all = await db.select().from(profilesTable).where(eq(profilesTable.userId, req.user!.userId));
  if (all.length <= 1) {
    res.status(400).json({ error: "Cannot delete the last profile" });
    return;
  }
  await db.delete(profilesTable).where(and(eq(profilesTable.id, params.data.id), eq(profilesTable.userId, req.user!.userId)));
  res.sendStatus(204);
});

export default router;
