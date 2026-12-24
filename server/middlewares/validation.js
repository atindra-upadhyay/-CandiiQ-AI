import Joi from "joi";
import { AppError } from "../utils/errorHandler.js";

// Validation middleware factory
export const validate = (schema) => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      const messages = error.details.map((d) => d.message).join(", ");
      throw new AppError(messages, 400);
    }

    req.body = value;
    next();
  };
};

// Validation schemas
export const generateQuestionSchema = Joi.object({
  role: Joi.string().max(100).trim().required(),
  experience: Joi.string().max(100).trim().required(),
  mode: Joi.string().valid("HR", "Technical").required(),
  resumeText: Joi.string().optional().allow(""),
  projects: Joi.array().items(Joi.string().max(100)).optional(),
  skills: Joi.array().items(Joi.string().max(100)).optional(),
});

export const submitAnswerSchema = Joi.object({
  interviewId: Joi.string().required(),
  questionIndex: Joi.number().min(0).required(),
  answer: Joi.string().max(5000).optional().allow(""),
  timeTaken: Joi.number().min(0).required(),
});

export const finishInterviewSchema = Joi.object({
  interviewId: Joi.string().required(),
});

export const createOrderSchema = Joi.object({
  planId: Joi.string().required(),
  amount: Joi.number().optional(),
  credits: Joi.number().optional(),
});

export const verifyPaymentSchema = Joi.object({
  razorpay_order_id: Joi.string().required(),
  razorpay_payment_id: Joi.string().required(),
  razorpay_signature: Joi.string().required(),
  payment_method: Joi.string().optional().allow(""),
  method_details: Joi.object().optional().allow(null),
});

export const simulatePaymentSchema = Joi.object({
  orderId: Joi.string().required(),
  paymentMethod: Joi.string()
    .valid("upi", "card", "netbanking", "wallet")
    .default("upi"),
  methodDetails: Joi.object().optional().allow(null, {}),
  simulateFailure: Joi.boolean().default(false),
});
