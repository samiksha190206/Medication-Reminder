import { Router, type IRouter } from "express";
import { db, caregiversTable, usersTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";
import {
  AddCaregiverBody,
  RemoveCaregiverParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/caregivers", requireAuth, async (req, res): Promise<void> => {
  const caregiverUser = usersTable;
  const patientUser = usersTable;

  const caregivers = await db
    .select({
      id: caregiversTable.id,
      caregiverUserId: caregiversTable.caregiverUserId,
      caregiverName: caregiverUser.name,
      caregiverEmail: caregiverUser.email,
      patientUserId: caregiversTable.patientUserId,
      patientName: patientUser.name,
      createdAt: caregiversTable.createdAt,
    })
    .from(caregiversTable)
    .innerJoin(caregiverUser, eq(caregiversTable.caregiverUserId, caregiverUser.id))
    .innerJoin(patientUser, eq(caregiversTable.patientUserId, patientUser.id))
    .where(eq(caregiversTable.patientUserId, req.userId!));

  res.json(caregivers);
});

router.post("/caregivers", requireAuth, async (req, res): Promise<void> => {
  const parsed = AddCaregiverBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [caregiverUser] = await db.select().from(usersTable)
    .where(eq(usersTable.email, parsed.data.caregiverEmail));

  if (!caregiverUser) {
    res.status(404).json({ error: "User with that email not found" });
    return;
  }

  if (caregiverUser.id === req.userId) {
    res.status(400).json({ error: "Cannot add yourself as caregiver" });
    return;
  }

  const [existing] = await db.select().from(caregiversTable)
    .where(and(
      eq(caregiversTable.caregiverUserId, caregiverUser.id),
      eq(caregiversTable.patientUserId, req.userId!)
    ));

  if (existing) {
    res.status(400).json({ error: "Caregiver already added" });
    return;
  }

  const [patientUser] = await db.select().from(usersTable).where(eq(usersTable.id, req.userId!));

  const [caregiver] = await db.insert(caregiversTable).values({
    caregiverUserId: caregiverUser.id,
    patientUserId: req.userId!,
  }).returning();

  res.status(201).json({
    ...caregiver,
    caregiverName: caregiverUser.name,
    caregiverEmail: caregiverUser.email,
    patientName: patientUser?.name ?? "",
  });
});

router.delete("/caregivers/:id", requireAuth, async (req, res): Promise<void> => {
  const params = RemoveCaregiverParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [caregiver] = await db.delete(caregiversTable)
    .where(and(
      eq(caregiversTable.id, params.data.id),
      eq(caregiversTable.patientUserId, req.userId!)
    ))
    .returning();

  if (!caregiver) {
    res.status(404).json({ error: "Caregiver not found" });
    return;
  }

  res.json({ message: "Caregiver removed" });
});

export default router;
