import React, { useState } from "react";
import { FaArrowLeft, FaCheckCircle, FaHistory, FaShieldAlt } from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import axios from "axios";
import { ServerUrl } from "../App";
import { useSelector } from "react-redux";
import DemoCheckoutModal from "../components/DemoCheckoutModal";
import AuthModel from "../components/AuthModel";
import { auth } from "../utils/firebase";

function Pricing() {
  const navigate = useNavigate();
  const { userData } = useSelector((state) => state.user);

  const [selectedPlan, setSelectedPlan] = useState("basic");
  const [loadingPlan, setLoadingPlan] = useState(null);
  const [showAuth, setShowAuth] = useState(false);

  // Demo Checkout Modal state
  const [checkoutPlan, setCheckoutPlan] = useState(null);
  const [orderData, setOrderData] = useState(null);
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);

  const plans = [
    {
      id: "free",
      name: "Free",
      price: "₹0",
      amount: 0,
      credits: 100,
      description: "Perfect for beginners starting interview preparation.",
      features: [
        "100 AI Interview Credits",
        "Basic Performance Report",
        "Voice Interview Access",
        "Limited History Tracking",
      ],
      default: true,
    },
    {
      id: "basic",
      name: "Starter Pack",
      price: "₹100",
      amount: 100,
      credits: 150,
      description: "Great for focused practice and skill improvement.",
      features: [
        "150 AI Interview Credits",
        "Detailed Feedback",
        "Performance Analytics",
        "Full Interview History",
      ],
    },
    {
      id: "pro",
      name: "Pro Pack",
      price: "₹500",
      amount: 500,
      credits: 650,
      description: "Best value for serious job preparation.",
      features: [
        "650 AI Interview Credits",
        "Advanced AI Feedback",
        "Skill Trend Analysis",
        "Priority AI Processing",
      ],
      badge: "Best Value",
    },
  ];

  const handlePayment = async (plan) => {
    // If not authenticated, prompt sign in first
    if (!userData) {
      setShowAuth(true);
      return;
    }

    try {
      setLoadingPlan(plan.id);

      const amount = plan.id === "basic" ? 100 : plan.id === "pro" ? 500 : 0;

      let token = localStorage.getItem("candiiq_token");
      if (!token && auth.currentUser) {
        try {
          token = await auth.currentUser.getIdToken(true);
        } catch (tokErr) {
          console.warn("Could not refresh Firebase token:", tokErr);
        }
      }

      const headers = {};
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      // 1. Create simulated order via backend (backend validates plan and creates MongoDB record)
      const result = await axios.post(
        ServerUrl + "/api/payment/order",
        {
          planId: plan.id,
          amount: amount,
          credits: plan.credits,
        },
        {
          withCredentials: true,
          headers,
        },
      );

      // 2. Open Razorpay-inspired Demo Checkout modal
      setOrderData(result.data);
      setCheckoutPlan(plan);
      setShowCheckoutModal(true);
      setLoadingPlan(null);
    } catch (error) {
      console.error("Order creation error:", error);
      const msg = error.response?.data?.message || error.message;
      if (error.response?.status === 401) {
        setShowAuth(true);
      }
      alert("Payment Order Error: " + msg);
      setLoadingPlan(null);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-emerald-50/20 to-gray-100 py-16 px-6">
      {/* Top Navigation & Info */}
      <div className="max-w-6xl mx-auto mb-10 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-4 w-full md:w-auto">
          <button
            onClick={() => navigate("/")}
            className="p-3 rounded-full bg-white shadow-xs border border-gray-200 hover:shadow-md transition text-gray-700"
            title="Return to Home"
          >
            <FaArrowLeft />
          </button>

          <div>
            <h1 className="text-3xl font-extrabold text-gray-900">
              Choose Your Plan
            </h1>
            <p className="text-gray-500 text-sm mt-1">
              Top up your credits to practice unlimited AI mock interviews.
            </p>
          </div>
        </div>

        {/* Quick link to Demo Payment Dashboard */}
        <div className="flex items-center gap-3 w-full md:w-auto justify-end">
          <button
            onClick={() => navigate("/payments")}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-gray-200 shadow-xs hover:shadow text-xs font-semibold text-gray-700 transition"
          >
            <FaHistory className="text-emerald-600" />
            <span>Demo Payment Dashboard</span>
          </button>
        </div>
      </div>

      {/* Demo Sandbox Banner */}
      <div className="max-w-6xl mx-auto mb-10">
        <div className="bg-white border border-emerald-200 rounded-2xl p-4 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 text-emerald-800">
            <FaShieldAlt className="text-emerald-600 shrink-0" size={16} />
            <span>
              <strong>DEMO PAYMENT SYSTEM ACTIVE:</strong> Experience a fully simulated Razorpay-style checkout with dummy UPI, cards, and net banking without real financial transactions.
            </span>
          </div>
          <span className="bg-emerald-100 text-emerald-800 font-bold px-2.5 py-0.5 rounded-full shrink-0">
            Test Mode (100% Free)
          </span>
        </div>
      </div>

      {/* Pricing Cards Grid */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-6xl mx-auto">
        {plans.map((plan) => {
          const isSelected = selectedPlan === plan.id;

          return (
            <motion.div
              key={plan.id}
              whileHover={!plan.default ? { scale: 1.02 } : {}}
              onClick={() => !plan.default && setSelectedPlan(plan.id)}
              className={`relative rounded-3xl p-8 transition-all duration-300 border flex flex-col justify-between
                ${
                  isSelected
                    ? "border-emerald-600 shadow-xl bg-white ring-2 ring-emerald-500/20"
                    : "border-gray-200 bg-white shadow-sm hover:shadow-md"
                }
                ${plan.default ? "cursor-default" : "cursor-pointer"}
              `}
            >
              <div>
                {/* Badge */}
                {plan.badge && (
                  <div className="absolute top-6 right-6 bg-emerald-600 text-white text-xs font-semibold px-3.5 py-1 rounded-full shadow-xs">
                    {plan.badge}
                  </div>
                )}

                {/* Default Tag */}
                {plan.default && (
                  <div className="absolute top-6 right-6 bg-gray-100 text-gray-600 text-xs font-medium px-3 py-1 rounded-full">
                    Default Free
                  </div>
                )}

                {/* Plan Name */}
                <h3 className="text-xl font-bold text-gray-900">
                  {plan.name}
                </h3>

                {/* Price */}
                <div className="mt-4">
                  <span className="text-4xl font-extrabold text-emerald-600">
                    {plan.price}
                  </span>
                  <p className="text-gray-500 text-sm mt-1 font-medium">
                    +{plan.credits} AI Interview Credits
                  </p>
                </div>

                {/* Description */}
                <p className="text-gray-500 mt-4 text-sm leading-relaxed">
                  {plan.description}
                </p>

                {/* Features */}
                <div className="mt-6 space-y-3 text-left">
                  {plan.features.map((feature, i) => (
                    <div key={i} className="flex items-center gap-3">
                      <FaCheckCircle className="text-emerald-500 text-sm shrink-0" />
                      <span className="text-gray-700 text-sm">{feature}</span>
                    </div>
                  ))}
                </div>
              </div>

              {!plan.default ? (
                <button
                  disabled={loadingPlan === plan.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!isSelected) {
                      setSelectedPlan(plan.id);
                    } else {
                      handlePayment(plan);
                    }
                  }}
                  className={`w-full mt-8 py-3.5 rounded-xl font-semibold transition text-sm shadow-xs ${
                    isSelected
                      ? "bg-emerald-600 text-white hover:bg-emerald-700 hover:shadow-md"
                      : "bg-gray-100 text-gray-700 hover:bg-emerald-50"
                  }`}
                >
                  {loadingPlan === plan.id
                    ? "Initializing Demo..."
                    : isSelected
                      ? "Proceed to Demo Checkout"
                      : "Select Plan"}
                </button>
              ) : (
                <div className="mt-8 py-3 text-center text-xs text-gray-400 font-medium">
                  Included with account signup
                </div>
              )}
            </motion.div>
          );
        })}
      </div>

      {/* Razorpay-Inspired Demo Checkout Modal */}
      <DemoCheckoutModal
        isOpen={showCheckoutModal}
        onClose={() => setShowCheckoutModal(false)}
        plan={checkoutPlan}
        orderData={orderData}
        onSuccess={() => {
          navigate("/payments");
        }}
      />

      {/* Auth Modal if user is not signed in */}
      {showAuth && <AuthModel onClose={() => setShowAuth(false)} />}
    </div>
  );
}

export default Pricing;
