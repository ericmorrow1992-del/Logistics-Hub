import { Router, type IRouter } from "express";
import healthRouter from "./health.js";
import authRouter from "./auth.js";
import usersRouter from "./users.js";
import shipmentsRouter from "./shipments.js";
import trackingRouter from "./tracking.js";
import pricingRouter from "./pricing.js";
import adminRouter from "./admin.js";
import agentsRouter from "./agents.js";
import paymentsRouter from "./payments.js";
import notificationsRouter from "./notifications.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(usersRouter);
router.use(shipmentsRouter);
router.use(trackingRouter);
router.use(pricingRouter);
router.use(adminRouter);
router.use(agentsRouter);
router.use(paymentsRouter);
router.use(notificationsRouter);

export default router;
