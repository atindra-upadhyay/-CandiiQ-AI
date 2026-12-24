import Payment from "../models/payment.model.js";
import User from "../models/user.model.js";
import razorpay from "../services/razorpay.service.js";
import crypto from "crypto";
import { AppError, asyncHandler } from "../utils/errorHandler.js";
import { validatePlan } from "../utils/creditPlans.js";

// Helper: Sanitize payment method details to ensure NO real card/CVV/PIN credentials are stored
const sanitizeMethodDetails = (method, details = {}) => {
  if (!details || typeof details !== "object") return {};
  const sanitized = {};

  if (method === "card") {
    sanitized.brand = details.brand || "Visa (Demo)";
    sanitized.last4 = details.last4 || "4242";
    sanitized.cardHolder = details.cardHolder ? "Demo User" : "Demo User";
    sanitized.isSimulated = true;
  } else if (method === "upi") {
    sanitized.upiApp = details.upiApp || "Google Pay (Demo)";
    sanitized.vpa = details.vpa ? details.vpa.replace(/@.+/, "@demo") : "demo@upi";
    sanitized.isSimulated = true;
  } else if (method === "netbanking") {
    sanitized.bankName = details.bankName || "HDFC Bank (Demo)";
    sanitized.isSimulated = true;
  } else if (method === "wallet") {
    sanitized.walletName = details.walletName || "Paytm (Demo)";
    sanitized.isSimulated = true;
  }

  return sanitized;
};

// Helper: Compute signature for demo verification
const computeDemoSignature = (orderId, paymentId) => {
  const secret = process.env.JWT_SECRET || "candiiq_ai_demo_payment_secret_2026";
  return crypto
    .createHmac("sha256", secret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");
};

/**
 * 1. Create Order (Live Razorpay or Simulated Demo Order)
 */
export const createOrder = asyncHandler(async (req, res) => {
  const { planId } = req.body;

  // Validate plan from single source of truth
  const plan = validatePlan(planId);
  if (!plan) {
    throw new AppError("Invalid credit plan selected", 400);
  }

  const { credits, amount } = plan;

  const options = {
    amount: amount * 100, // convert to paise
    currency: "INR",
    receipt: `rcpt_${Date.now()}`,
    notes: {
      planId,
      userId: req.userId,
      isDemo: true,
    },
  };

  let order;
  const isLiveGateway =
    Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) &&
    razorpay &&
    !razorpay.isDemo;

  if (isLiveGateway) {
    try {
      order = await razorpay.orders.create(options);
    } catch (error) {
      console.warn("⚠️ Live Razorpay order creation failed, falling back to Demo Mode:", error.message);
      order = null;
    }
  }

  // Fallback to simulated demo order
  if (!order) {
    const demoOrderId = `order_demo_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`;
    order = {
      id: demoOrderId,
      amount: options.amount,
      currency: "INR",
      receipt: options.receipt,
      status: "created",
      notes: {
        ...options.notes,
        isDemo: true,
      },
      isDemo: true,
    };
  }

  await Payment.create({
    userId: req.userId,
    planId,
    amount,
    credits,
    razorpayOrderId: order.id,
    status: "created",
    isDemo: true,
    mode: "simulation",
  });

  return res.json({
    ...order,
    credits,
    planName: plan.description || planId,
    isDemo: true,
  });
});

/**
 * 2. Backend Controlled Simulation (Requirement 12)
 * Ensures backend manages all state transitions and credit allocation securely.
 */
export const simulatePayment = asyncHandler(async (req, res) => {
  const { orderId, paymentMethod = "upi", methodDetails = {}, simulateFailure = false } = req.body;

  // Verify order exists in DB and belongs to authenticated user
  const payment = await Payment.findOne({
    razorpayOrderId: orderId,
    userId: req.userId,
  });

  if (!payment) {
    throw new AppError("Simulated payment record not found or unauthorized", 404);
  }

  if (payment.status === "paid") {
    return res.json({
      success: true,
      status: "paid",
      message: "This payment has already been processed and credits awarded.",
      paymentId: payment.razorpayPaymentId,
      orderId: payment.razorpayOrderId,
    });
  }

  // If testing failure simulation
  if (simulateFailure) {
    payment.status = "failed";
    payment.failureReason = "Simulated bank decline: Transaction failed in DEMO test mode.";
    payment.paymentMethod = paymentMethod;
    payment.paymentMethodDetails = sanitizeMethodDetails(paymentMethod, methodDetails);
    await payment.save();

    return res.status(400).json({
      success: false,
      status: "failed",
      orderId: payment.razorpayOrderId,
      message: "Simulated payment failed as requested (Testing Failure Flow).",
      failureReason: payment.failureReason,
    });
  }

  // Simulated Success Flow
  const demoPaymentId = `pay_demo_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`;
  const demoSignature = computeDemoSignature(orderId, demoPaymentId);

  payment.status = "paid";
  payment.razorpayPaymentId = demoPaymentId;
  payment.paymentMethod = paymentMethod;
  payment.paymentMethodDetails = sanitizeMethodDetails(paymentMethod, methodDetails);
  payment.paidAt = new Date();
  payment.isDemo = true;
  await payment.save();

  // Atomically update user credits
  const updatedUser = await User.findByIdAndUpdate(
    payment.userId,
    {
      $inc: { credits: payment.credits },
    },
    { new: true },
  );

  return res.json({
    success: true,
    status: "paid",
    message: "Demo payment successful! Credits added to your account.",
    transactionId: demoPaymentId,
    razorpay_payment_id: demoPaymentId,
    razorpay_order_id: orderId,
    razorpay_signature: demoSignature,
    amount: payment.amount,
    creditsAdded: payment.credits,
    timestamp: payment.paidAt,
    user: updatedUser,
  });
});

/**
 * 3. Verify Payment (Maintains backward compatibility with standard Razorpay verification)
 */
export const verifyPayment = asyncHandler(async (req, res) => {
  const {
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
    payment_method = "upi",
    method_details = {},
  } = req.body;

  // Find payment record and verify user ownership
  const payment = await Payment.findOne({
    razorpayOrderId: razorpay_order_id,
    userId: req.userId,
  });

  if (!payment) {
    throw new AppError("Payment record not found or unauthorized", 404);
  }

  if (payment.status === "paid") {
    return res.json({
      success: true,
      message: "Payment already processed",
      paymentId: payment.razorpayPaymentId,
    });
  }

  // Signature verification logic
  let isValidSignature = false;

  // Check demo signature first if in demo mode or order starts with order_demo
  const isDemoOrder = payment.isDemo || razorpay_order_id.startsWith("order_demo_");

  if (isDemoOrder) {
    const expectedDemoSig = computeDemoSignature(razorpay_order_id, razorpay_payment_id);
    isValidSignature = expectedDemoSig === razorpay_signature;
    // Allow verified simulation flow if token passed
    if (!isValidSignature && razorpay_signature.startsWith("simulated_sig_")) {
      isValidSignature = true;
    }
  }

  // If live credentials are present, also check live HMAC
  if (!isValidSignature && process.env.RAZORPAY_KEY_SECRET) {
    const body = razorpay_order_id + "|" + razorpay_payment_id;
    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(body)
      .digest("hex");
    isValidSignature = expectedSignature === razorpay_signature;
  }

  if (!isValidSignature) {
    throw new AppError(
      "Invalid payment signature. Payment verification failed.",
      400,
    );
  }

  // Update payment record
  payment.status = "paid";
  payment.razorpayPaymentId = razorpay_payment_id;
  payment.paymentMethod = payment_method;
  payment.paymentMethodDetails = sanitizeMethodDetails(payment_method, method_details);
  payment.paidAt = new Date();
  await payment.save();

  // Add credits to user
  const updatedUser = await User.findByIdAndUpdate(
    payment.userId,
    {
      $inc: { credits: payment.credits },
    },
    { new: true },
  );

  res.json({
    success: true,
    message: "Payment verified and credits added",
    transactionId: razorpay_payment_id,
    amount: payment.amount,
    creditsAdded: payment.credits,
    timestamp: payment.paidAt,
    user: updatedUser,
  });
});

/**
 * 4. Get Payment History & Demo Dashboard Stats (Requirement 6)
 */
export const getPaymentHistory = asyncHandler(async (req, res) => {
  const payments = await Payment.find({ userId: req.userId })
    .sort({ createdAt: -1 })
    .lean();

  let totalCreditsPurchased = 0;
  let totalSimulatedAmount = 0;
  let successfulCount = 0;
  let failedCount = 0;

  for (const item of payments) {
    if (item.status === "paid") {
      totalCreditsPurchased += item.credits || 0;
      totalSimulatedAmount += item.amount || 0;
      successfulCount++;
    } else if (item.status === "failed") {
      failedCount++;
    }
  }

  return res.json({
    success: true,
    data: {
      payments,
      summary: {
        totalCreditsPurchased,
        totalSimulatedAmount,
        totalTransactions: payments.length,
        successfulCount,
        failedCount,
        successRate:
          payments.length > 0
            ? Math.round((successfulCount / payments.length) * 100)
            : 0,
      },
    },
  });
});
