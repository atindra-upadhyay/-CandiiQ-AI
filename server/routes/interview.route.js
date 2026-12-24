import express from "express";
import isAuth from "../middlewares/isAuth.js";
import { upload } from "../middlewares/multer.js";
import { requireDbConnection } from "../middlewares/dbGuard.js";
import {
  analyzeResume,
  finishInterview,
  generateQuestion,
  getInterviewReport,
  getMyInterviews,
  submitAnswer,
} from "../controllers/interview.controller.js";
import {
  validate,
  generateQuestionSchema,
  submitAnswerSchema,
  finishInterviewSchema,
} from "../middlewares/validation.js";

const interviewRouter = express.Router();

// Guard all interview operations requiring database
interviewRouter.use(requireDbConnection);

interviewRouter.post("/resume", isAuth, upload.single("resume"), analyzeResume);
interviewRouter.post(
  "/generate-questions",
  isAuth,
  validate(generateQuestionSchema),
  generateQuestion,
);
interviewRouter.post(
  "/submit-answer",
  isAuth,
  validate(submitAnswerSchema),
  submitAnswer,
);
interviewRouter.post(
  "/finish",
  isAuth,
  validate(finishInterviewSchema),
  finishInterview,
);

interviewRouter.get("/get-interview", isAuth, getMyInterviews);
interviewRouter.get("/report/:id", isAuth, getInterviewReport);

export default interviewRouter;
