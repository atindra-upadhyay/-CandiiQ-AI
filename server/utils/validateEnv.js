// Validate required environment variables
export const validateEnv = () => {
  const coreRequired = [
    "MONGODB_URL",
    "JWT_SECRET",
  ];

  const missing = coreRequired.filter((key) => !process.env[key]);

  // Check for AI API key (Gemini primary, OpenRouter fallback during migration)
  if (!process.env.GEMINI_API_KEY && !process.env.OPEN_ROUTER_API_KEY) {
    missing.push("GEMINI_API_KEY");
  }

  if (missing.length > 0) {
    console.error("❌ Missing required environment variables:", missing);
    console.error(
      "⚠️  Application will not function properly without these variables",
    );
    process.exit(1);
  }

  console.log("✅ All core environment variables are present");
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
    console.log("💳 Payment Gateway: DEMO / PAYMENT TEST MODE active (No live Razorpay keys required)");
  } else {
    console.log("💳 Payment Gateway: Live Razorpay credentials detected");
  }

  if (process.env.GEMINI_API_KEY) {
    const geminiModel = process.env.GEMINI_MODEL || "gemini-3.5-flash (default)";
    console.log(`🤖 AI Provider: Google Gemini API (${geminiModel})`);
  } else {
    console.log(`🤖 AI Provider: OpenRouter fallback (${process.env.OPENROUTER_MODEL || "openai/gpt-4o-mini"})`);
  }

  console.log("🔧 Environment:", process.env.NODE_ENV || "development");
};
