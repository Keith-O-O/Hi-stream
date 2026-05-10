import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import profilesRouter from "./profiles";
import contentRouter from "./content";
import watchlistRouter from "./watchlist";
import progressRouter from "./progress";
import subscriptionRouter from "./subscription";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(profilesRouter);
router.use(contentRouter);
router.use(watchlistRouter);
router.use(progressRouter);
router.use(subscriptionRouter);

export default router;
