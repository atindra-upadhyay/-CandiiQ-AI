import express from "express";
import { googleAuth, logOut } from "../controllers/auth.controller.js";
import { requireDbConnection } from "../middlewares/dbGuard.js";

const authRouter = express.Router();

authRouter.post("/google", requireDbConnection, googleAuth);
authRouter.get("/logout", logOut);

export default authRouter;