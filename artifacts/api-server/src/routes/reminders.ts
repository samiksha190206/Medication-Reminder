import { Router, type IRouter } from "express";
import { db, remindersTable, medicationsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";
import {
  CreateReminderBody,
  UpdateReminderBody,
  UpdateReminderParams,
  DeleteReminderParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/reminders", requireAuth, async (req, res): Promise<void> => {
  const reminders = await db
    .select({
      id: remindersTable.id,
      medicationId: remindersTable.medicationId,
      medicationName: medicationsTable.name,
      medicationColor: medicationsTable.color,
      time: remindersTable.time,
      days: remindersTable.days,
      isActive: remindersTable.isActive,
      soundEnabled: remindersTable.soundEnabled,
      createdAt: remindersTable.createdAt,
    })
    .from(remindersTable)
    .innerJoin(medicationsTable, eq(remindersTable.medicationId, medicationsTable.id))
    .where(eq(medicationsTable.userId, req.userId!))
    .orderBy(remindersTable.time);

  res.json(reminders);
});

router.post("/reminders", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreateReminderBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [med] = await db.select().from(medicationsTable)
    .where(and(eq(medicationsTable.id, parsed.data.medicationId), eq(medicationsTable.userId, req.userId!)));

  if (!med) {
    res.status(404).json({ error: "Medication not found" });
    return;
  }

  const [reminder] = await db.insert(remindersTable).values({
    medicationId: parsed.data.medicationId,
    time: parsed.data.time,
    days: parsed.data.days,
    soundEnabled: parsed.data.soundEnabled ?? true,
  }).returning();

  res.status(201).json({
    ...reminder,
    medicationName: med.name,
    medicationColor: med.color,
  });
});

router.put("/reminders/:id", requireAuth, async (req, res): Promise<void> => {
  const params = UpdateReminderParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateReminderBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Partial<typeof remindersTable.$inferInsert> = {};
  if (parsed.data.time !== undefined) updateData.time = parsed.data.time;
  if (parsed.data.days !== undefined) updateData.days = parsed.data.days;
  if (parsed.data.isActive !== undefined) updateData.isActive = parsed.data.isActive;
  if (parsed.data.soundEnabled !== undefined) updateData.soundEnabled = parsed.data.soundEnabled;

  const [reminder] = await db.update(remindersTable)
    .set(updateData)
    .where(eq(remindersTable.id, params.data.id))
    .returning();

  if (!reminder) {
    res.status(404).json({ error: "Reminder not found" });
    return;
  }

  const [med] = await db.select().from(medicationsTable).where(eq(medicationsTable.id, reminder.medicationId));

  res.json({
    ...reminder,
    medicationName: med?.name ?? "",
    medicationColor: med?.color ?? null,
  });
});

router.delete("/reminders/:id", requireAuth, async (req, res): Promise<void> => {
  const params = DeleteReminderParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [reminder] = await db.delete(remindersTable)
    .where(eq(remindersTable.id, params.data.id))
    .returning();

  if (!reminder) {
    res.status(404).json({ error: "Reminder not found" });
    return;
  }

  res.json({ message: "Reminder deleted" });
});

export default router;
