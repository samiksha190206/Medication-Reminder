import { pgTable, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const caregiversTable = pgTable("caregivers", {
  id: serial("id").primaryKey(),
  caregiverUserId: integer("caregiver_user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  patientUserId: integer("patient_user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertCaregiverSchema = createInsertSchema(caregiversTable).omit({ id: true, createdAt: true });
export type InsertCaregiver = z.infer<typeof insertCaregiverSchema>;
export type Caregiver = typeof caregiversTable.$inferSelect;
