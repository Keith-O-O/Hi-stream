import { Router, type IRouter } from "express";
import { db, subscriptionsTable, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { authenticate } from "../middlewares/authenticate";
import { UpdateSubscriptionBody } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/subscription", authenticate, async (req, res): Promise<void> => {
  const [sub] = await db.select().from(subscriptionsTable).where(eq(subscriptionsTable.userId, req.user!.userId));
  if (!sub) {
    // Create default free subscription
    const [newSub] = await db.insert(subscriptionsTable).values({ userId: req.user!.userId, tier: "free", status: "active" }).returning();
    res.json({
      id: newSub.id,
      userId: newSub.userId,
      tier: newSub.tier,
      status: newSub.status,
      startedAt: newSub.startedAt.toISOString(),
      expiresAt: newSub.expiresAt?.toISOString() ?? null,
    });
    return;
  }
  res.json({
    id: sub.id,
    userId: sub.userId,
    tier: sub.tier,
    status: sub.status,
    startedAt: sub.startedAt.toISOString(),
    expiresAt: sub.expiresAt?.toISOString() ?? null,
  });
});

router.post("/subscription", authenticate, async (req, res): Promise<void> => {
  const parsed = UpdateSubscriptionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { tier } = parsed.data;
  const existing = await db.select().from(subscriptionsTable).where(eq(subscriptionsTable.userId, req.user!.userId));

  let sub;
  if (existing.length > 0) {
    [sub] = await db.update(subscriptionsTable)
      .set({ tier, status: "active" })
      .where(eq(subscriptionsTable.userId, req.user!.userId))
      .returning();
  } else {
    [sub] = await db.insert(subscriptionsTable)
      .values({ userId: req.user!.userId, tier, status: "active" })
      .returning();
  }
  // Also update user's subscription field
  await db.update(usersTable).set({ subscription: tier }).where(eq(usersTable.id, req.user!.userId));

  res.json({
    id: sub.id,
    userId: sub.userId,
    tier: sub.tier,
    status: sub.status,
    startedAt: sub.startedAt.toISOString(),
    expiresAt: sub.expiresAt?.toISOString() ?? null,
  });
});

export default router;
