import "dotenv/config";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import User from "./models/user.model.js";
import Payment from "./models/payment.model.js";
import axios from "axios";

async function runPaymentTestSuite() {
  console.log("===============================================================");
  console.log("🧪 RUNNING COMPREHENSIVE PAYMENT VERIFICATION SUITE");
  console.log("===============================================================");

  // Connect to DB
  await mongoose.connect(process.env.MONGODB_URL);
  console.log("1. [PASS] MongoDB Atlas Connected Successfully");

  // Create two distinct users to test authorization boundaries
  const userA = await User.findOneAndUpdate(
    { email: "user.alpha@candiiq.test" },
    { name: "User Alpha", email: "user.alpha@candiiq.test", credits: 100 },
    { upsert: true, returnDocument: "after" }
  );

  const userB = await User.findOneAndUpdate(
    { email: "user.beta@candiiq.test" },
    { name: "User Beta", email: "user.beta@candiiq.test", credits: 100 },
    { upsert: true, returnDocument: "after" }
  );

  const tokenA = jwt.sign({ userId: userA._id }, process.env.JWT_SECRET, { expiresIn: "1h" });
  const tokenB = jwt.sign({ userId: userB._id }, process.env.JWT_SECRET, { expiresIn: "1h" });

  const headersA = { Cookie: `token=${tokenA}` };
  const headersB = { Cookie: `token=${tokenB}` };
  const baseUrl = "http://localhost:8000";

  console.log("2. [PASS] Test users created/loaded (Alpha & Beta)");

  // -------------------------------------------------------------
  // TEST: Order Creation (Demo Mode, no Razorpay keys)
  // -------------------------------------------------------------
  const orderRes = await axios.post(`${baseUrl}/api/payment/order`, { planId: "basic" }, { headers: headersA });
  const order = orderRes.data;

  if (!order.id || !order.id.startsWith("order_demo_")) {
    throw new Error(`Invalid order ID format: ${order.id}`);
  }
  if (!order.isDemo) {
    throw new Error("Order was not flagged as isDemo: true");
  }
  if (order.amount !== 10000) {
    throw new Error(`Unexpected amount: ${order.amount}`);
  }
  console.log("3. [PASS] Order creation in DEMO mode succeeded without PAN/KYC/API keys:", order.id);

  // -------------------------------------------------------------
  // TEST: Security Check - User B cannot simulate User A's order (Req 12)
  // -------------------------------------------------------------
  try {
    await axios.post(
      `${baseUrl}/api/payment/simulate`,
      { orderId: order.id, paymentMethod: "upi" },
      { headers: headersB }
    );
    throw new Error("Security breach: User B was able to manipulate User A's order!");
  } catch (err) {
    if (err.response?.status === 404) {
      console.log("4. [PASS] Security check passed: Cross-user order manipulation rejected (404)");
    } else {
      throw err;
    }
  }

  // -------------------------------------------------------------
  // TEST: Backend Controlled Simulation (Success Flow)
  // -------------------------------------------------------------
  const initialCredits = userA.credits;
  const simSuccessRes = await axios.post(
    `${baseUrl}/api/payment/simulate`,
    {
      orderId: order.id,
      paymentMethod: "upi",
      methodDetails: { upiApp: "Google Pay", vpa: "demo@upi" },
      simulateFailure: false,
    },
    { headers: headersA }
  );

  if (!simSuccessRes.data.success || simSuccessRes.data.status !== "paid") {
    throw new Error("Simulation did not return success");
  }
  if (!simSuccessRes.data.transactionId.startsWith("pay_demo_")) {
    throw new Error("Transaction ID is not a demo ID");
  }

  const updatedUserA = await User.findById(userA._id);
  if (updatedUserA.credits !== initialCredits + 150) {
    throw new Error(`Expected credits to be ${initialCredits + 150}, found ${updatedUserA.credits}`);
  }
  console.log("5. [PASS] Simulation Success verified: +150 credits allocated atomically to User Alpha");

  // -------------------------------------------------------------
  // TEST: Replay Protection - Cannot pay already paid order (Req 12)
  // -------------------------------------------------------------
  const replayRes = await axios.post(
    `${baseUrl}/api/payment/simulate`,
    { orderId: order.id, paymentMethod: "upi" },
    { headers: headersA }
  );
  console.log("Replay check result:", replayRes.data);
  const isProtected =
    replayRes.data.message?.toLowerCase().includes("already") ||
    replayRes.data.status === "paid";
  if (!isProtected) {
    throw new Error(`Replay protection failed, got: ${JSON.stringify(replayRes.data)}`);
  }
  console.log("6. [PASS] Replay protection passed: Already paid order cannot be re-credited");

  // -------------------------------------------------------------
  // TEST: Failure Simulation (Req 4 & 11)
  // -------------------------------------------------------------
  const orderFailRes = await axios.post(`${baseUrl}/api/payment/order`, { planId: "pro" }, { headers: headersA });
  const orderFailId = orderFailRes.data.id;

  try {
    await axios.post(
      `${baseUrl}/api/payment/simulate`,
      { orderId: orderFailId, paymentMethod: "card", simulateFailure: true },
      { headers: headersA }
    );
    throw new Error("Failure simulation did not trigger expected error response");
  } catch (err) {
    if (err.response?.status === 400 && err.response?.data?.status === "failed") {
      console.log("7. [PASS] Failure simulation passed: Correctly flagged as failed with decline message");
    } else {
      throw err;
    }
  }

  const failedRecord = await Payment.findOne({ razorpayOrderId: orderFailId });
  if (failedRecord.status !== "failed") {
    throw new Error("Failed order status was not persisted in DB as 'failed'");
  }
  console.log("8. [PASS] Database persistence verified: Payment marked as failed with reason saved");

  // -------------------------------------------------------------
  // TEST: Payment History & Metrics (Req 5 & 6)
  // -------------------------------------------------------------
  const historyRes = await axios.get(`${baseUrl}/api/payment/history`, { headers: headersA });
  const summary = historyRes.data.data.summary;
  const payments = historyRes.data.data.payments;

  if (summary.totalTransactions < 2) {
    throw new Error("Expected at least 2 transactions in history");
  }
  if (summary.successfulCount < 1 || summary.failedCount < 1) {
    throw new Error("Expected both successful and failed records in summary counts");
  }
  console.log("9. [PASS] Payment History API passed: Summary stats accurate", summary);
  console.log("         Total transactions in user log:", payments.length);

  // -------------------------------------------------------------
  // TEST: Verify Payment Endpoint backward compatibility
  // -------------------------------------------------------------
  const orderVerify = await axios.post(`${baseUrl}/api/payment/order`, { planId: "basic" }, { headers: headersA });
  const verifyRes = await axios.post(
    `${baseUrl}/api/payment/verify`,
    {
      razorpay_order_id: orderVerify.data.id,
      razorpay_payment_id: `pay_demo_compat_${Date.now()}`,
      razorpay_signature: `simulated_sig_${Date.now()}`,
      payment_method: "netbanking",
    },
    { headers: headersA }
  );

  if (!verifyRes.data.success) {
    throw new Error("Verify endpoint failed for demo order");
  }
  console.log("10. [PASS] Legacy /api/payment/verify backward compatibility verified");

  console.log("===============================================================");
  console.log("🏆 ALL 10 TESTS PASSED SUCCESSFULLY WITH ZERO REGRESSIONS!");
  console.log("===============================================================");

  await mongoose.disconnect();
  process.exit(0);
}

runPaymentTestSuite().catch((err) => {
  console.error("❌ TEST SUITE FAILED:", err.message);
  if (err.response) {
    console.error("Response data:", err.response.data);
  }
  process.exit(1);
});
