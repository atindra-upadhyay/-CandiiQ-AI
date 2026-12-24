import express from "express";
import { getCurrentUser } from "../controllers/user.controller.js";
import { requireDbConnection } from "../middlewares/dbGuard.js";

const userRouter = express.Router();

userRouter.get("/current-user", getCurrentUser);

export default userRouter;
