import { Router, type IRouter } from "express";
import { db, medicationsTable, remindersTable, medicationLogsTable } from "@workspace/db";
import { eq, and, gte, lte, sql } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";

const router: IRouter = Router();

const DAY_NAMES = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

router.get("/dashboard/summary", requireAuth, async (req, res): Promise<void> => {
  const meds = await db.select().from(medicationsTable)
    .where(and(eq(medicationsTable.userId, req.userId!), eq(medicationsTable.isActive, true)));

  const activeReminders = await db
    .select({ count: sql<number>`count(*)` })
    .from(remindersTable)
    .innerJoin(medicationsTable, eq(remindersTable.medicationId, medicationsTable.id))
    .where(and(
      eq(medicationsTable.userId, req.userId!),
      eq(remindersTable.isActive, true)
    ));

  const today = new Date();
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const todayEnd = new Date(todayStart.getTime() + 24 * 60 * 60 * 1000);

  const todayDay = DAY_NAMES[today.getDay()];

  const todayReminderRows = await db
    .select({ id: remindersTable.id })
    .from(remindersTable)
    .innerJoin(medicationsTable, eq(remindersTable.medicationId, medicationsTable.id))
    .where(and(
      eq(medicationsTable.userId, req.userId!),
      eq(remindersTable.isActive, true),
      sql`${remindersTable.days} @> ARRAY[${todayDay}]::text[]`
    ));

  const todayTotal = todayReminderRows.length;

  const todayLogs = await db
    .select({ id: medicationLogsTable.id })
    .from(medicationLogsTable)
    .innerJoin(medicationsTable, eq(medicationLogsTable.medicationId, medicationsTable.id))
    .where(and(
      eq(medicationsTable.userId, req.userId!),
      eq(medicationLogsTable.status, "taken"),
      gte(medicationLogsTable.takenAt, todayStart),
      lte(medicationLogsTable.takenAt, todayEnd)
    ));

  const todayTaken = todayLogs.length;

  const thirtyDaysAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);
  const recentLogs = await db
    .select()
    .from(medicationLogsTable)
    .innerJoin(medicationsTable, eq(medicationLogsTable.medicationId, medicationsTable.id))
    .where(and(
      eq(medicationsTable.userId, req.userId!),
      gte(medicationLogsTable.takenAt, thirtyDaysAgo)
    ));

  const takenCount = recentLogs.filter(l => l.medication_logs.status === "taken").length;
  const adherenceRate = recentLogs.length > 0 ? Math.round((takenCount / recentLogs.length) * 100) : 0;

  res.json({
    totalMedications: meds.length,
    activeReminders: Number(activeReminders[0]?.count ?? 0),
    todayTaken,
    todayTotal,
    adherenceRate,
    streakDays: 0,
  });
});

router.get("/dashboard/today-reminders", requireAuth, async (req, res): Promise<void> => {
  const today = new Date();
  const todayDay = DAY_NAMES[today.getDay()];
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const todayEnd = new Date(todayStart.getTime() + 24 * 60 * 60 * 1000);

  const reminders = await db
    .select({
      reminderId: remindersTable.id,
      medicationId: medicationsTable.id,
      medicationName: medicationsTable.name,
      medicationColor: medicationsTable.color,
      dosage: medicationsTable.dosage,
      unit: medicationsTable.unit,
      time: remindersTable.time,
    })
    .from(remindersTable)
    .innerJoin(medicationsTable, eq(remindersTable.medicationId, medicationsTable.id))
    .where(and(
      eq(medicationsTable.userId, req.userId!),
      eq(remindersTable.isActive, true),
      sql`${remindersTable.days} @> ARRAY[${todayDay}]::text[]`
    ))
    .orderBy(remindersTable.time);

  const logs = await db
    .select()
    .from(medicationLogsTable)
    .innerJoin(medicationsTable, eq(medicationLogsTable.medicationId, medicationsTable.id))
    .where(and(
      eq(medicationsTable.userId, req.userId!),
      gte(medicationLogsTable.takenAt, todayStart),
      lte(medicationLogsTable.takenAt, todayEnd)
    ));

  const result = reminders.map(r => {
    const matchingLog = logs.find(l => l.medication_logs.reminderId === r.reminderId);
    return {
      ...r,
      status: matchingLog ? matchingLog.medication_logs.status : "pending",
      logId: matchingLog?.medication_logs.id ?? null,
    };
  });

  res.json(result);
});

router.get("/dashboard/adherence", requireAuth, async (req, res): Promise<void> => {
  const today = new Date();
  const result = [];

  for (let i = 6; i >= 0; i--) {
    const date = new Date(today.getTime() - i * 24 * 60 * 60 * 1000);
    const dateStr = date.toISOString().split("T")[0];
    const dayStart = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);
    const dayName = DAY_NAMES[date.getDay()];

    const dayReminders = await db
      .select({ id: remindersTable.id })
      .from(remindersTable)
      .innerJoin(medicationsTable, eq(remindersTable.medicationId, medicationsTable.id))
      .where(and(
        eq(medicationsTable.userId, req.userId!),
        eq(remindersTable.isActive, true),
        sql`${remindersTable.days} @> ARRAY[${dayName}]::text[]`
      ));

    const dayLogs = await db
      .select()
      .from(medicationLogsTable)
      .innerJoin(medicationsTable, eq(medicationLogsTable.medicationId, medicationsTable.id))
      .where(and(
        eq(medicationsTable.userId, req.userId!),
        gte(medicationLogsTable.takenAt, dayStart),
        lte(medicationLogsTable.takenAt, dayEnd)
      ));

    const total = dayReminders.length;
    const taken = dayLogs.filter(l => l.medication_logs.status === "taken").length;
    const rate = total > 0 ? Math.round((taken / total) * 100) : 0;

    result.push({ date: dateStr, taken, total, rate });
  }

  res.json(result);
});

export default router;
