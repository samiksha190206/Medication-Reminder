import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { medicationsTable } from "./medications";
import { remindersTable } from "./reminders";

export const medicationLogsTable = pgTable("medication_logs", {
  id: serial("id").primaryKey(),
  medicationId: integer("medication_id").notNull().references(() => medicationsTable.id, { onDelete: "cascade" }),
  reminderId: integer("reminder_id").references(() => remindersTable.id, { onDelete: "set null" }),
  takenAt: timestamp("taken_at", { withTimezone: true }).notNull().defaultNow(),
  status: text("status").notNull().default("taken"),
  notes: text("notes"),
});

export const insertMedicationLogSchema = createInsertSchema(medicationLogsTable).omit({ id: true });
export type InsertMedicationLog = z.infer<typeof insertMedicationLogSchema>;
export type MedicationLog = typeof medicationLogsTable.$inferSelect;
