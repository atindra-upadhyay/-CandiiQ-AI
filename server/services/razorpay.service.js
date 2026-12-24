import Razorpay from "razorpay";

let razorpay = null;

const hasLiveCredentials =
  Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);

if (hasLiveCredentials) {
  try {
    razorpay = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });
  } catch (err) {
    console.warn("⚠️ Failed to initialize Razorpay SDK. Falling back to Demo Mode.", err.message);
  }
}

// Fallback demo mock if live credentials are not present or failed
if (!razorpay) {
  razorpay = {
    isDemo: true,
    orders: {
      create: async (options) => {
        const orderId = `order_demo_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
        return {
          id: orderId,
          entity: "order",
          amount: options.amount,
          amount_paid: 0,
          amount_due: options.amount,
          currency: options.currency || "INR",
          receipt: options.receipt,
          status: "created",
          attempts: 0,
          notes: {
            ...options.notes,
            isDemo: true,
          },
          created_at: Math.floor(Date.now() / 1000),
        };
      },
    },
  };
}

export default razorpay;
