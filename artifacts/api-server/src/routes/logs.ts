import { Router, type IRouter } from "express";
import { db, medicationLogsTable, medicationsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";
import { CreateLogBody } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/logs", requireAuth, async (req, res): Promise<void> => {
  const logs = await db
    .select({
      id: medicationLogsTable.id,
      medicationId: medicationLogsTable.medicationId,
      medicationName: medicationsTable.name,
      reminderId: medicationLogsTable.reminderId,
      takenAt: medicationLogsTable.takenAt,
      status: medicationLogsTable.status,
      notes: medicationLogsTable.notes,
    })
    .from(medicationLogsTable)
    .innerJoin(medicationsTable, eq(medicationLogsTable.medicationId, medicationsTable.id))
    .where(eq(medicationsTable.userId, req.userId!))
    .orderBy(medicationLogsTable.takenAt);

  res.json(logs);
});

router.post("/logs", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreateLogBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [med] = await db.select().from(medicationsTable)
    .where(eq(medicationsTable.id, parsed.data.medicationId));

  if (!med) {
    res.status(404).json({ error: "Medication not found" });
    return;
  }

  const [log] = await db.insert(medicationLogsTable).values({
    medicationId: parsed.data.medicationId,
    reminderId: parsed.data.reminderId ?? null,
    status: parsed.data.status,
    notes: parsed.data.notes ?? null,
    takenAt: parsed.data.takenAt ? new Date(parsed.data.takenAt) : new Date(),
  }).returning();

  res.status(201).json({
    ...log,
    medicationName: med.name,
  });
});

export default router;
