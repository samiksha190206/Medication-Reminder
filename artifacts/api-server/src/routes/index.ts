import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import medicationsRouter from "./medications";
import remindersRouter from "./reminders";
import logsRouter from "./logs";
import healthRecordsRouter from "./health_records";
import reportsRouter from "./reports";
import caregiversRouter from "./caregivers";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(medicationsRouter);
router.use(remindersRouter);
router.use(logsRouter);
router.use(healthRecordsRouter);
router.use(reportsRouter);
router.use(caregiversRouter);
router.use(dashboardRouter);

export default router;
