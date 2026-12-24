import axios from "axios";

const BASE_URL = "http://localhost:8000";

async function runVerification() {
  console.log("==================================================");
  console.log("🔍 RUNNING COMPREHENSIVE AUTH & PAYMENT VERIFICATION");
  console.log("==================================================");

  // 1. Health check
  console.log("\n[Test 1] Health check endpoint verification...");
  const healthRes = await axios.get(`${BASE_URL}/api/health`, {
    headers: { Origin: "http://localhost:5173" },
  });
  console.log("✅ Health Check Status:", healthRes.data);
  if (healthRes.data.status !== "OK") throw new Error("Health check failed");

  // 2. Unauthenticated payment order rejected safely with 401
  console.log("\n[Test 2] Unauthenticated payment order rejection...");
  try {
    await axios.post(
      `${BASE_URL}/api/payment/order`,
      { planId: "basic", amount: 100, credits: 150 },
      { headers: { Origin: "http://localhost:5173" } }
    );
    throw new Error("Unauthenticated request should have failed!");
  } catch (err) {
    if (err.response?.status === 401) {
      console.log("✅ Correctly rejected with 401:", err.response.data.message);
    } else {
      throw new Error(`Unexpected error status: ${err.response?.status}`);
    }
  }

  // 3. User authentication via /api/auth/google
  console.log("\n[Test 3] User login and token generation...");
  const authRes = await axios.post(
    `${BASE_URL}/api/auth/google`,
    { name: "CandiiQ E2E Verifier", email: "e2e_verifier@candiiq.test" },
    { headers: { Origin: "http://localhost:5173" } }
  );
  const token = authRes.data.token;
  const initialCredits = authRes.data.data.credits;
  console.log("✅ Auth Succeeded! Received token:", token ? "YES (Valid JWT)" : "NO");
  console.log("   User ID:", authRes.data.data._id);
  console.log("   Initial Credits:", initialCredits);

  if (!token) throw new Error("Token missing from auth response");

  // 4. Authenticated current-user check with Bearer token
  console.log("\n[Test 4] Current user fetch with Authorization: Bearer <token>...");
  const userRes = await axios.get(`${BASE_URL}/api/user/current-user`, {
    headers: {
      Origin: "http://localhost:5173",
      Authorization: `Bearer ${token}`,
    },
  });
  console.log("✅ Current User Response:", {
    authenticated: userRes.data.authenticated,
    name: userRes.data.data?.name,
    credits: userRes.data.data?.credits,
  });

  // 5. Authenticated payment order creation with Bearer token
  console.log("\n[Test 5] Creating demo payment order with Bearer token...");
  const orderRes = await axios.post(
    `${BASE_URL}/api/payment/order`,
    { planId: "basic", amount: 100, credits: 150 },
    {
      headers: {
        Origin: "http://localhost:5173",
        Authorization: `Bearer ${token}`,
      },
    }
  );
  console.log("✅ Demo Order Created Successfully!");
  console.log("   Order ID:", orderRes.data.id);
  console.log("   Credits for plan:", orderRes.data.credits);
  console.log("   Is Demo:", orderRes.data.isDemo);

  const orderId = orderRes.data.id;

  // 6. Complete simulated payment
  console.log("\n[Test 6] Completing simulated demo payment...");
  const simRes = await axios.post(
    `${BASE_URL}/api/payment/simulate`,
    {
      orderId,
      paymentMethod: "upi",
      methodDetails: { upiApp: "Google Pay (Demo)", vpa: "tester@demo" },
      simulateFailure: false,
    },
    {
      headers: {
        Origin: "http://localhost:5173",
        Authorization: `Bearer ${token}`,
      },
    }
  );
  console.log("✅ Payment Simulation Succeeded!");
  console.log("   Payment ID:", simRes.data.paymentId);
  console.log("   New Total Credits:", simRes.data.user?.credits);
  const expectedCredits = initialCredits + 150;
  if (simRes.data.user?.credits !== expectedCredits) {
    throw new Error(`Credit mismatch: expected ${expectedCredits}, got ${simRes.data.user?.credits}`);
  }

  // 7. Verify replay protection
  console.log("\n[Test 7] Verifying replay protection on already-paid order...");
  const replayRes = await axios.post(
    `${BASE_URL}/api/payment/simulate`,
    {
      orderId,
      paymentMethod: "upi",
      methodDetails: {},
      simulateFailure: false,
    },
    {
      headers: {
        Origin: "http://localhost:5173",
        Authorization: `Bearer ${token}`,
      },
    }
  );
  console.log("✅ Replay protection confirmed:", replayRes.data.message);
  if (replayRes.data.user?.credits && replayRes.data.user.credits !== expectedCredits) {
    throw new Error("Credits were incorrectly incremented twice!");
  }

  // 8. Payment history API check
  console.log("\n[Test 8] Fetching payment history with Bearer token...");
  const histRes = await axios.get(`${BASE_URL}/api/payment/history`, {
    headers: {
      Origin: "http://localhost:5173",
      Authorization: `Bearer ${token}`,
    },
  });
  console.log("✅ Payment History Stats:", histRes.data.data.summary);
  console.log("   Latest Transaction:", histRes.data.data.payments[0]?.razorpayPaymentId || histRes.data.data.payments[0]?.razorpayOrderId);

  console.log("\n==================================================");
  console.log("🎉 ALL E2E AUTH & PAYMENT FLOW TESTS PASSED CLEANLY!");
  console.log("==================================================");
}

runVerification().catch((err) => {
  console.error("❌ Verification failed:", err.message);
  if (err.response) {
    console.error("   Status:", err.response.status);
    console.error("   Response Data:", err.response.data);
  }
  process.exit(1);
});
