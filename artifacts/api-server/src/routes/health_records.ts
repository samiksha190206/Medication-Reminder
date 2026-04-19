import { Router, type IRouter } from "express";
import { db, healthRecordsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";
import {
  CreateHealthRecordBody,
  DeleteHealthRecordParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/health-records", requireAuth, async (req, res): Promise<void> => {
  const records = await db.select().from(healthRecordsTable)
    .where(eq(healthRecordsTable.userId, req.userId!))
    .orderBy(healthRecordsTable.recordedAt);
  res.json(records);
});

router.post("/health-records", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreateHealthRecordBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [record] = await db.insert(healthRecordsTable).values({
    userId: req.userId!,
    type: parsed.data.type,
    value: parsed.data.value,
    unit: parsed.data.unit,
    notes: parsed.data.notes ?? null,
    recordedAt: parsed.data.recordedAt ? new Date(parsed.data.recordedAt) : new Date(),
  }).returning();

  res.status(201).json(record);
});

router.delete("/health-records/:id", requireAuth, async (req, res): Promise<void> => {
  const params = DeleteHealthRecordParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [record] = await db.delete(healthRecordsTable)
    .where(and(eq(healthRecordsTable.id, params.data.id), eq(healthRecordsTable.userId, req.userId!)))
    .returning();

  if (!record) {
    res.status(404).json({ error: "Health record not found" });
    return;
  }

  res.json({ message: "Health record deleted" });
});

export default router;
