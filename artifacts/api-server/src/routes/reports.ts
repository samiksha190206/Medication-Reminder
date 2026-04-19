import { Router, type IRouter } from "express";
import { db, reportsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";
import {
  UploadReportBody,
  DeleteReportParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/reports", requireAuth, async (req, res): Promise<void> => {
  const reports = await db.select({
    id: reportsTable.id,
    userId: reportsTable.userId,
    title: reportsTable.title,
    reportType: reportsTable.reportType,
    fileName: reportsTable.fileName,
    fileSize: reportsTable.fileSize,
    mimeType: reportsTable.mimeType,
    uploadedAt: reportsTable.uploadedAt,
  }).from(reportsTable)
    .where(eq(reportsTable.userId, req.userId!))
    .orderBy(reportsTable.uploadedAt);
  res.json(reports);
});

router.post("/reports/upload", requireAuth, async (req, res): Promise<void> => {
  const parsed = UploadReportBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const fileSize = Math.round((parsed.data.fileData.length * 3) / 4);

  const [report] = await db.insert(reportsTable).values({
    userId: req.userId!,
    title: parsed.data.title,
    reportType: parsed.data.reportType ?? "general",
    fileName: parsed.data.fileName,
    fileData: parsed.data.fileData,
    mimeType: parsed.data.mimeType ?? "application/octet-stream",
    fileSize,
  }).returning();

  res.status(201).json({
    id: report.id,
    userId: report.userId,
    title: report.title,
    reportType: report.reportType,
    fileName: report.fileName,
    fileSize: report.fileSize,
    mimeType: report.mimeType,
    uploadedAt: report.uploadedAt,
  });
});

router.delete("/reports/:id", requireAuth, async (req, res): Promise<void> => {
  const params = DeleteReportParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [report] = await db.delete(reportsTable)
    .where(and(eq(reportsTable.id, params.data.id), eq(reportsTable.userId, req.userId!)))
    .returning();

  if (!report) {
    res.status(404).json({ error: "Report not found" });
    return;
  }

  res.json({ message: "Report deleted" });
});

export default router;
