import express from "express";
import isAuth from "../middlewares/isAuth.js";
import { requireDbConnection } from "../middlewares/dbGuard.js";
import {
  createOrder,
  verifyPayment,
  simulatePayment,
  getPaymentHistory,
} from "../controllers/payment.controller.js";
import {
  validate,
  createOrderSchema,
  verifyPaymentSchema,
  simulatePaymentSchema,
} from "../middlewares/validation.js";

const paymentRouter = express.Router();

// Guard all payment operations requiring database
paymentRouter.use(requireDbConnection);

paymentRouter.post("/order", isAuth, validate(createOrderSchema), createOrder);
paymentRouter.post(
  "/verify",
  isAuth,
  validate(verifyPaymentSchema),
  verifyPayment,
);
paymentRouter.post(
  "/simulate",
  isAuth,
  validate(simulatePaymentSchema),
  simulatePayment,
);
paymentRouter.get("/history", isAuth, getPaymentHistory);

export default paymentRouter;
