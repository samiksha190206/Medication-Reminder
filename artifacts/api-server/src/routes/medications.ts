import { Router, type IRouter } from "express";
import { db, medicationsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";
import {
  CreateMedicationBody,
  UpdateMedicationBody,
  GetMedicationParams,
  UpdateMedicationParams,
  DeleteMedicationParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/medications", requireAuth, async (req, res): Promise<void> => {
  const meds = await db.select().from(medicationsTable)
    .where(eq(medicationsTable.userId, req.userId!))
    .orderBy(medicationsTable.createdAt);
  res.json(meds);
});

router.post("/medications", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreateMedicationBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [med] = await db.insert(medicationsTable).values({
    userId: req.userId!,
    ...parsed.data,
  }).returning();

  res.status(201).json(med);
});

router.get("/medications/:id", requireAuth, async (req, res): Promise<void> => {
  const params = GetMedicationParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [med] = await db.select().from(medicationsTable)
    .where(and(eq(medicationsTable.id, params.data.id), eq(medicationsTable.userId, req.userId!)));

  if (!med) {
    res.status(404).json({ error: "Medication not found" });
    return;
  }

  res.json(med);
});

router.put("/medications/:id", requireAuth, async (req, res): Promise<void> => {
  const params = UpdateMedicationParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateMedicationBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [med] = await db.update(medicationsTable)
    .set(parsed.data)
    .where(and(eq(medicationsTable.id, params.data.id), eq(medicationsTable.userId, req.userId!)))
    .returning();

  if (!med) {
    res.status(404).json({ error: "Medication not found" });
    return;
  }

  res.json(med);
});

router.delete("/medications/:id", requireAuth, async (req, res): Promise<void> => {
  const params = DeleteMedicationParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [med] = await db.delete(medicationsTable)
    .where(and(eq(medicationsTable.id, params.data.id), eq(medicationsTable.userId, req.userId!)))
    .returning();

  if (!med) {
    res.status(404).json({ error: "Medication not found" });
    return;
  }

  res.json({ message: "Medication deleted" });
});

export default router;
