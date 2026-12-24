import React, { useState, useEffect } from "react";
import { motion } from "motion/react";
import {
  FaTimes,
  FaCreditCard,
  FaUniversity,
  FaWallet,
  FaMobileAlt,
  FaCopy,
  FaCheck,
  FaLock,
  FaShieldAlt,
  FaExclamationCircle,
} from "react-icons/fa";
import { BsQrCodeScan } from "react-icons/bs";
import axios from "axios";
import { ServerUrl } from "../App";
import { useDispatch } from "react-redux";
import { setUserData } from "../redux/userSlice";

export default function DemoCheckoutModal({
  isOpen,
  onClose,
  plan,
  orderData,
  onSuccess,
}) {
  const dispatch = useDispatch();

  // Tab navigation
  const [activeTab, setActiveTab] = useState("upi"); // 'upi' | 'card' | 'netbanking' | 'wallet'

  // Sub-options & form inputs
  const [upiOption, setUpiOption] = useState("apps"); // 'apps' | 'qr' | 'id'
  const [selectedUpiApp, setSelectedUpiApp] = useState("Google Pay");
  const [upiId, setUpiId] = useState("demo@upi");

  // Card details (Demo dummy test data)
  const [cardNumber, setCardNumber] = useState("4242 •••• •••• 4242");
  const [cardBrand, setCardBrand] = useState("Visa");
  const cardExpiry = "12/28";
  const cardHolder = "Demo User";

  // Net banking details
  const [selectedBank, setSelectedBank] = useState("HDFC Bank");

  // Wallet details
  const [selectedWallet, setSelectedWallet] = useState("Paytm");

  // Simulation controls
  const [simulateOutcome, setSimulateOutcome] = useState("success"); // 'success' | 'failure'

  // Processing state
  const [processingStage, setProcessingStage] = useState(0); // 0: idle, 1..3: stages
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState(null); // { success: boolean, data: object }
  const [copiedId, setCopiedId] = useState(false);

  // Reset state when modal opens
  useEffect(() => {
    if (isOpen) {
      setProcessingStage(0);
      setIsProcessing(false);
      setResult(null);
      setCopiedId(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  // Format currency
  const formattedAmount = (plan?.amount || 0).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
  });

  // Handle simulated payment submission
  const handlePayNow = async () => {
    setIsProcessing(true);
    setProcessingStage(1);

    // Realistic multi-stage animation
    const stage1Timer = setTimeout(() => setProcessingStage(2), 650);
    const stage2Timer = setTimeout(() => setProcessingStage(3), 1300);

    try {
      // Gather sanitized payment details (NO real credentials)
      let methodDetails = {};
      if (activeTab === "upi") {
        methodDetails = {
          type: "UPI",
          upiApp: upiOption === "apps" ? selectedUpiApp : upiOption === "qr" ? "QR Scan" : "UPI ID",
          vpa: upiOption === "id" ? upiId : "demo@upi",
        };
      } else if (activeTab === "card") {
        methodDetails = {
          type: "Card",
          brand: cardBrand,
          last4: "4242",
          cardHolder: "Demo User",
        };
      } else if (activeTab === "netbanking") {
        methodDetails = {
          type: "Net Banking",
          bankName: selectedBank,
        };
      } else if (activeTab === "wallet") {
        methodDetails = {
          type: "Wallet",
          walletName: selectedWallet,
        };
      }

      // Allow 2000ms for realistic simulation experience
      await new Promise((res) => setTimeout(res, 2000));

      const response = await axios.post(
        ServerUrl + "/api/payment/simulate",
        {
          orderId: orderData?.id,
          paymentMethod: activeTab,
          methodDetails,
          simulateFailure: simulateOutcome === "failure",
        },
        { withCredentials: true },
      );

      clearTimeout(stage1Timer);
      clearTimeout(stage2Timer);

      if (response.data.success) {
        if (response.data.user) {
          dispatch(setUserData(response.data.user));
        }
        setResult({
          success: true,
          data: response.data,
          methodDetails,
        });
      } else {
        setResult({
          success: false,
          data: response.data,
          error: response.data.message || "Simulated payment declined",
        });
      }
    } catch (err) {
      clearTimeout(stage1Timer);
      clearTimeout(stage2Timer);

      setResult({
        success: false,
        error:
          err.response?.data?.message ||
          err.response?.data?.failureReason ||
          "Simulated bank decline: Transaction failed in test mode.",
        orderId: orderData?.id,
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCopyTransactionId = (id) => {
    if (!id) return;
    navigator.clipboard.writeText(id);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-[999] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        transition={{ duration: 0.2 }}
        className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-gray-100 overflow-hidden my-6"
      >
        {/* Top Header with Brand & Demo Banner */}
        <div className="bg-gradient-to-r from-gray-900 via-gray-800 to-black text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-400 font-bold">
              ⚡
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-semibold text-base tracking-tight text-white">
                  CandiiQ AI Checkout
                </h3>
                <span className="bg-amber-400/20 text-amber-300 border border-amber-400/40 text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full">
                  Demo Test Mode
                </span>
              </div>
              <p className="text-xs text-gray-400">
                {plan?.name || "Credit Plan"} • +{plan?.credits || 0} Credits
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            disabled={isProcessing}
            className="text-gray-400 hover:text-white transition p-1.5 rounded-full hover:bg-white/10"
          >
            <FaTimes size={16} />
          </button>
        </div>

        {/* Notice Strip: Clearly Identifying as Demo (Req 2, 14) */}
        <div className="bg-amber-50 border-b border-amber-200/80 px-6 py-2 flex items-center justify-between text-xs text-amber-800">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
            <span>
              <strong>Simulated Sandbox:</strong> No actual money or card data is charged or stored.
            </span>
          </div>
          <span className="text-[11px] font-mono text-amber-700 hidden sm:inline">
            Order: {orderData?.id ? orderData.id.slice(0, 18) + "..." : "DEMO_ORDER"}
          </span>
        </div>

        {/* Main Content Area */}
        <div className="p-6">
          {/* STATE 1: PROCESSING */}
          {isProcessing ? (
            <div className="py-12 px-6 flex flex-col items-center justify-center text-center">
              <div className="relative w-20 h-20 mb-6">
                <div className="w-20 h-20 rounded-full border-4 border-gray-200 border-t-emerald-600 animate-spin"></div>
                <div className="absolute inset-0 flex items-center justify-center text-emerald-600">
                  <FaLock size={22} />
                </div>
              </div>

              <h4 className="text-xl font-bold text-gray-800 mb-2">
                Simulating Payment Authorization
              </h4>

              <div className="max-w-md w-full bg-gray-50 rounded-2xl p-4 border border-gray-200 text-left space-y-2.5 my-4">
                <div className="flex items-center gap-3 text-sm">
                  <div
                    className={`w-5 h-5 rounded-full flex items-center justify-center text-xs ${
                      processingStage >= 1
                        ? "bg-emerald-600 text-white"
                        : "bg-gray-200 text-gray-600"
                    }`}
                  >
                    ✓
                  </div>
                  <span
                    className={
                      processingStage >= 1
                        ? "text-gray-800 font-medium"
                        : "text-gray-400"
                    }
                  >
                    Connecting to demo bank simulator...
                  </span>
                </div>

                <div className="flex items-center gap-3 text-sm">
                  <div
                    className={`w-5 h-5 rounded-full flex items-center justify-center text-xs ${
                      processingStage >= 2
                        ? "bg-emerald-600 text-white"
                        : "bg-gray-200 text-gray-600"
                    }`}
                  >
                    {processingStage >= 2 ? "✓" : "2"}
                  </div>
                  <span
                    className={
                      processingStage >= 2
                        ? "text-gray-800 font-medium"
                        : "text-gray-400"
                    }
                  >
                    Performing 3D-Secure sandbox verification...
                  </span>
                </div>

                <div className="flex items-center gap-3 text-sm">
                  <div
                    className={`w-5 h-5 rounded-full flex items-center justify-center text-xs ${
                      processingStage >= 3
                        ? "bg-emerald-600 text-white"
                        : "bg-gray-200 text-gray-600"
                    }`}
                  >
                    {processingStage >= 3 ? "✓" : "3"}
                  </div>
                  <span
                    className={
                      processingStage >= 3
                        ? "text-gray-800 font-medium"
                        : "text-gray-400"
                    }
                  >
                    Allocating {plan?.credits} AI interview credits...
                  </span>
                </div>
              </div>

              <p className="text-xs text-gray-500">
                Please do not refresh or close this demo window.
              </p>
            </div>
          ) : result ? (
            /* STATE 2: RESULT (SUCCESS OR FAILURE) */
            <div className="py-6 px-2 text-center">
              {result.success ? (
                <div>
                  <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4 ring-8 ring-emerald-50">
                    <FaCheck size={30} />
                  </div>
                  <h4 className="text-2xl font-bold text-gray-800">
                    Payment Successful! 🎉
                  </h4>
                  <p className="text-gray-500 text-sm mt-1">
                    Your simulated transaction was completed and credits are now active.
                  </p>

                  {/* Receipt Card */}
                  <div className="bg-gray-50 border border-gray-200 rounded-2xl p-5 my-6 max-w-lg mx-auto text-left space-y-3">
                    <div className="flex items-center justify-between pb-3 border-b border-gray-200">
                      <div>
                        <p className="text-xs text-gray-500 uppercase font-semibold">
                          Amount Paid (Demo)
                        </p>
                        <p className="text-2xl font-bold text-emerald-600">
                          {formattedAmount}
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="bg-emerald-100 text-emerald-700 text-xs font-semibold px-3 py-1 rounded-full">
                          +{result.data?.creditsAdded || plan?.credits} Credits
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 text-xs">
                      <div>
                        <span className="text-gray-400 block">Status:</span>
                        <span className="font-semibold text-emerald-600 flex items-center gap-1.5 mt-0.5">
                          <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                          PAID (SIMULATED)
                        </span>
                      </div>

                      <div>
                        <span className="text-gray-400 block">Timestamp:</span>
                        <span className="font-medium text-gray-700 block mt-0.5">
                          {new Date(
                            result.data?.timestamp || Date.now(),
                          ).toLocaleString()}
                        </span>
                      </div>
                    </div>

                    <div className="text-xs pt-1">
                      <span className="text-gray-400 block mb-1">
                        Demo Transaction ID:
                      </span>
                      <div className="flex items-center justify-between bg-white px-3 py-2 rounded-lg border border-gray-200 font-mono text-gray-800">
                        <span className="truncate mr-2">
                          {result.data?.transactionId || result.data?.razorpay_payment_id}
                        </span>
                        <button
                          onClick={() =>
                            handleCopyTransactionId(
                              result.data?.transactionId ||
                                result.data?.razorpay_payment_id,
                            )
                          }
                          className="text-gray-500 hover:text-black flex items-center gap-1 shrink-0 text-[11px]"
                        >
                          {copiedId ? (
                            <>
                              <FaCheck className="text-emerald-500" /> Copied
                            </>
                          ) : (
                            <>
                              <FaCopy /> Copy
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="text-xs pt-1">
                      <span className="text-gray-400 block mb-1">Demo Order ID:</span>
                      <span className="font-mono text-gray-600 text-[11px] block truncate">
                        {orderData?.id || result.data?.razorpay_order_id}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-center gap-3">
                    <button
                      onClick={() => {
                        onClose();
                        if (onSuccess) onSuccess(result.data);
                      }}
                      className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-xl transition shadow"
                    >
                      Done & Return
                    </button>
                  </div>
                </div>
              ) : (
                /* FAILURE RESULT */
                <div>
                  <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4 ring-8 ring-red-50">
                    <FaExclamationCircle size={30} />
                  </div>
                  <h4 className="text-2xl font-bold text-gray-800">
                    Payment Simulation Declined
                  </h4>
                  <p className="text-red-500 text-sm mt-1 max-w-md mx-auto">
                    {result.error || "The simulated payment failed as requested for testing error handling."}
                  </p>

                  <div className="bg-gray-50 border border-gray-200 rounded-2xl p-4 my-6 max-w-md mx-auto text-left text-xs space-y-2">
                    <p className="text-gray-500">
                      <strong>Note:</strong> You selected "Simulate Failure" or the test transaction was declined. No credits were added to your balance.
                    </p>
                    <p className="font-mono text-gray-600 text-[11px] truncate">
                      Order ID: {orderData?.id || result.orderId}
                    </p>
                  </div>

                  <div className="flex items-center justify-center gap-3">
                    <button
                      onClick={() => {
                        setResult(null);
                        setSimulateOutcome("success");
                      }}
                      className="px-5 py-2.5 bg-gray-900 hover:bg-black text-white font-medium rounded-xl transition"
                    >
                      Try Again (Normal Flow)
                    </button>
                    <button
                      onClick={onClose}
                      className="px-5 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium rounded-xl transition"
                    >
                      Close
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* STATE 0: CHECKOUT METHOD SELECTION & INPUTS */
            <div>
              {/* Order summary bar */}
              <div className="flex items-center justify-between bg-gray-50 border border-gray-200 rounded-2xl p-4 mb-5">
                <div>
                  <span className="text-xs uppercase tracking-wider text-gray-400 font-semibold block">
                    Total Amount
                  </span>
                  <span className="text-2xl font-extrabold text-gray-900">
                    {formattedAmount}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-xs text-gray-400 block">Plan Selected</span>
                  <span className="text-sm font-semibold text-emerald-600">
                    {plan?.name} (+{plan?.credits} Credits)
                  </span>
                </div>
              </div>

              {/* Two-Column Razorpay Checkout Experience */}
              <div className="grid md:grid-cols-12 gap-5">
                {/* Left Navigation Tabs */}
                <div className="md:col-span-4 flex md:flex-col gap-1.5 overflow-x-auto pb-2 md:pb-0">
                  <button
                    type="button"
                    onClick={() => setActiveTab("upi")}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl text-left text-sm font-medium transition ${
                      activeTab === "upi"
                        ? "bg-emerald-50 text-emerald-800 border border-emerald-200 shadow-xs"
                        : "text-gray-600 hover:bg-gray-50 border border-transparent"
                    }`}
                  >
                    <div
                      className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                        activeTab === "upi"
                          ? "bg-emerald-600 text-white"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      <BsQrCodeScan size={14} />
                    </div>
                    <div>
                      <span className="block font-semibold">UPI</span>
                      <span className="text-[10px] text-gray-400 block">
                        GPay, PhonePe, QR
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab("card")}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl text-left text-sm font-medium transition ${
                      activeTab === "card"
                        ? "bg-emerald-50 text-emerald-800 border border-emerald-200 shadow-xs"
                        : "text-gray-600 hover:bg-gray-50 border border-transparent"
                    }`}
                  >
                    <div
                      className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                        activeTab === "card"
                          ? "bg-emerald-600 text-white"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      <FaCreditCard size={14} />
                    </div>
                    <div>
                      <span className="block font-semibold">Card</span>
                      <span className="text-[10px] text-gray-400 block">
                        Visa, MC, RuPay
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab("netbanking")}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl text-left text-sm font-medium transition ${
                      activeTab === "netbanking"
                        ? "bg-emerald-50 text-emerald-800 border border-emerald-200 shadow-xs"
                        : "text-gray-600 hover:bg-gray-50 border border-transparent"
                    }`}
                  >
                    <div
                      className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                        activeTab === "netbanking"
                          ? "bg-emerald-600 text-white"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      <FaUniversity size={14} />
                    </div>
                    <div>
                      <span className="block font-semibold">Net Banking</span>
                      <span className="text-[10px] text-gray-400 block">
                        All Indian Banks
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab("wallet")}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl text-left text-sm font-medium transition ${
                      activeTab === "wallet"
                        ? "bg-emerald-50 text-emerald-800 border border-emerald-200 shadow-xs"
                        : "text-gray-600 hover:bg-gray-50 border border-transparent"
                    }`}
                  >
                    <div
                      className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                        activeTab === "wallet"
                          ? "bg-emerald-600 text-white"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      <FaWallet size={14} />
                    </div>
                    <div>
                      <span className="block font-semibold">Wallets</span>
                      <span className="text-[10px] text-gray-400 block">
                        Paytm, PhonePe
                      </span>
                    </div>
                  </button>
                </div>

                {/* Right Form & Options Panel */}
                <div className="md:col-span-8 bg-gray-50/70 border border-gray-200 rounded-2xl p-5 min-h-[310px] flex flex-col justify-between">
                  {/* TAB: UPI */}
                  {activeTab === "upi" && (
                    <div className="space-y-4">
                      <div className="flex border-b border-gray-200 pb-3 gap-4">
                        <button
                          type="button"
                          onClick={() => setUpiOption("apps")}
                          className={`text-xs font-semibold pb-1 border-b-2 transition ${
                            upiOption === "apps"
                              ? "border-emerald-600 text-emerald-600"
                              : "border-transparent text-gray-500 hover:text-gray-700"
                          }`}
                        >
                          UPI Apps
                        </button>
                        <button
                          type="button"
                          onClick={() => setUpiOption("qr")}
                          className={`text-xs font-semibold pb-1 border-b-2 transition ${
                            upiOption === "qr"
                              ? "border-emerald-600 text-emerald-600"
                              : "border-transparent text-gray-500 hover:text-gray-700"
                          }`}
                        >
                          Simulated QR Code
                        </button>
                        <button
                          type="button"
                          onClick={() => setUpiOption("id")}
                          className={`text-xs font-semibold pb-1 border-b-2 transition ${
                            upiOption === "id"
                              ? "border-emerald-600 text-emerald-600"
                              : "border-transparent text-gray-500 hover:text-gray-700"
                          }`}
                        >
                          UPI ID
                        </button>
                      </div>

                      {upiOption === "apps" && (
                        <div>
                          <p className="text-xs text-gray-500 mb-3">
                            Select a simulated UPI app to initiate test checkout:
                          </p>
                          <div className="grid grid-cols-2 gap-2.5">
                            {[
                              { name: "Google Pay", color: "border-blue-200 bg-blue-50/40 text-blue-800" },
                              { name: "PhonePe", color: "border-purple-200 bg-purple-50/40 text-purple-800" },
                              { name: "Paytm", color: "border-sky-200 bg-sky-50/40 text-sky-800" },
                              { name: "BHIM UPI", color: "border-emerald-200 bg-emerald-50/40 text-emerald-800" },
                            ].map((app) => (
                              <button
                                key={app.name}
                                type="button"
                                onClick={() => setSelectedUpiApp(app.name)}
                                className={`p-3 rounded-xl border text-left text-xs font-semibold flex items-center justify-between transition ${
                                  selectedUpiApp === app.name
                                    ? "border-emerald-600 bg-white shadow-xs ring-1 ring-emerald-600"
                                    : "border-gray-200 bg-white hover:border-gray-300"
                                }`}
                              >
                                <span>{app.name}</span>
                                {selectedUpiApp === app.name && (
                                  <span className="w-2 h-2 rounded-full bg-emerald-600"></span>
                                )}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {upiOption === "qr" && (
                        <div className="flex flex-col items-center justify-center text-center py-2">
                          {/* SVG QR Code Simulation */}
                          <div className="bg-white p-3 rounded-xl shadow-xs border border-gray-200 mb-2">
                            <svg width="120" height="120" viewBox="0 0 100 100">
                              <rect width="100" height="100" fill="white" />
                              <rect x="10" y="10" width="25" height="25" fill="#111827" />
                              <rect x="15" y="15" width="15" height="15" fill="white" />
                              <rect x="18" y="18" width="9" height="9" fill="#111827" />
                              
                              <rect x="65" y="10" width="25" height="25" fill="#111827" />
                              <rect x="70" y="15" width="15" height="15" fill="white" />
                              <rect x="73" y="18" width="9" height="9" fill="#111827" />
                              
                              <rect x="10" y="65" width="25" height="25" fill="#111827" />
                              <rect x="15" y="70" width="15" height="15" fill="white" />
                              <rect x="18" y="73" width="9" height="9" fill="#111827" />
                              
                              <rect x="42" y="15" width="8" height="8" fill="#111827" />
                              <rect x="48" y="35" width="12" height="12" fill="#111827" />
                              <rect x="65" y="45" width="15" height="8" fill="#111827" />
                              <rect x="42" y="55" width="8" height="15" fill="#111827" />
                              <rect x="70" y="70" width="12" height="12" fill="#111827" />
                              <rect x="55" y="75" width="8" height="8" fill="#111827" />
                            </svg>
                          </div>
                          <span className="text-xs text-gray-500 font-medium">
                            Scan with any UPI App (Simulated Sandbox)
                          </span>
                        </div>
                      )}

                      {upiOption === "id" && (
                        <div className="space-y-2">
                          <label className="text-xs font-semibold text-gray-700 block">
                            Simulated Virtual Payment Address (VPA)
                          </label>
                          <input
                            type="text"
                            value={upiId}
                            onChange={(e) => setUpiId(e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                            placeholder="e.g. demo@okhdfcbank"
                          />
                          <p className="text-[11px] text-gray-400">
                            Pre-filled with demo VPA for seamless one-click simulation.
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB: CARD */}
                  {activeTab === "card" && (
                    <div className="space-y-3">
                      {/* Graphical Card Preview */}
                      <div className="bg-gradient-to-r from-gray-900 via-gray-800 to-emerald-950 text-white rounded-xl p-4 shadow-md text-xs relative overflow-hidden">
                        <div className="absolute right-3 top-3 text-[10px] font-bold tracking-widest text-emerald-400 uppercase">
                          DEMO TEST CARD
                        </div>
                        <div className="w-8 h-6 bg-amber-400/80 rounded-md mb-3 flex items-center justify-center text-[9px] font-mono font-bold text-gray-900">
                          CHIP
                        </div>
                        <p className="font-mono text-sm tracking-widest mb-2">
                          {cardNumber}
                        </p>
                        <div className="flex justify-between items-center text-[10px] text-gray-300">
                          <div>
                            <span className="text-[8px] text-gray-400 block uppercase">
                              Cardholder
                            </span>
                            <span>{cardHolder}</span>
                          </div>
                          <div>
                            <span className="text-[8px] text-gray-400 block uppercase">
                              Expires
                            </span>
                            <span>{cardExpiry}</span>
                          </div>
                          <div className="font-bold text-xs text-white">
                            {cardBrand}
                          </div>
                        </div>
                      </div>

                      {/* Card form inputs */}
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div className="col-span-2">
                          <label className="text-gray-600 block mb-1">
                            Card Number (Demo)
                          </label>
                          <input
                            type="text"
                            readOnly
                            value={cardNumber}
                            className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-gray-700 font-mono text-xs"
                          />
                        </div>
                        <div>
                          <label className="text-gray-600 block mb-1">
                            Expiry (MM/YY)
                          </label>
                          <input
                            type="text"
                            readOnly
                            value={cardExpiry}
                            className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-gray-700 font-mono text-xs"
                          />
                        </div>
                        <div>
                          <label className="text-gray-600 block mb-1">
                            CVV (Simulated)
                          </label>
                          <input
                            type="password"
                            readOnly
                            value="123"
                            className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-gray-700 font-mono text-xs"
                          />
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setCardNumber("4242 •••• •••• 4242");
                            setCardBrand("Visa");
                          }}
                          className={`text-[10px] px-2.5 py-1 rounded-full border transition ${
                            cardBrand === "Visa"
                              ? "bg-emerald-100 text-emerald-800 border-emerald-300 font-semibold"
                              : "bg-white text-gray-600 border-gray-200"
                          }`}
                        >
                          Visa Demo
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setCardNumber("5555 •••• •••• 5555");
                            setCardBrand("Mastercard");
                          }}
                          className={`text-[10px] px-2.5 py-1 rounded-full border transition ${
                            cardBrand === "Mastercard"
                              ? "bg-emerald-100 text-emerald-800 border-emerald-300 font-semibold"
                              : "bg-white text-gray-600 border-gray-200"
                          }`}
                        >
                          Mastercard Demo
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setCardNumber("6080 •••• •••• 1234");
                            setCardBrand("RuPay");
                          }}
                          className={`text-[10px] px-2.5 py-1 rounded-full border transition ${
                            cardBrand === "RuPay"
                              ? "bg-emerald-100 text-emerald-800 border-emerald-300 font-semibold"
                              : "bg-white text-gray-600 border-gray-200"
                          }`}
                        >
                          RuPay Demo
                        </button>
                      </div>
                    </div>
                  )}

                  {/* TAB: NET BANKING */}
                  {activeTab === "netbanking" && (
                    <div className="space-y-3">
                      <p className="text-xs text-gray-500">
                        Choose your simulated bank for demo authorization:
                      </p>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        {[
                          "HDFC Bank",
                          "State Bank of India (SBI)",
                          "ICICI Bank",
                          "Axis Bank",
                          "Kotak Mahindra Bank",
                          "Punjab National Bank",
                        ].map((bank) => (
                          <button
                            key={bank}
                            type="button"
                            onClick={() => setSelectedBank(bank)}
                            className={`p-2.5 rounded-xl border text-left font-medium transition ${
                              selectedBank === bank
                                ? "border-emerald-600 bg-white ring-1 ring-emerald-600 text-gray-900"
                                : "border-gray-200 bg-white text-gray-600 hover:border-gray-300"
                            }`}
                          >
                            <span className="block truncate">{bank}</span>
                          </button>
                        ))}
                      </div>
                      <p className="text-[11px] text-gray-400">
                        Selected: <strong className="text-gray-700">{selectedBank}</strong>
                      </p>
                    </div>
                  )}

                  {/* TAB: WALLETS */}
                  {activeTab === "wallet" && (
                    <div className="space-y-3">
                      <p className="text-xs text-gray-500">
                        Select a pre-funded simulated wallet:
                      </p>
                      <div className="space-y-2 text-xs">
                        {[
                          { name: "Paytm Wallet", bal: "₹2,500.00" },
                          { name: "PhonePe Wallet", bal: "₹1,200.00" },
                          { name: "Amazon Pay", bal: "₹3,400.00" },
                          { name: "Mobikwik", bal: "₹850.00" },
                        ].map((w) => (
                          <button
                            key={w.name}
                            type="button"
                            onClick={() => setSelectedWallet(w.name)}
                            className={`w-full p-3 rounded-xl border text-left flex items-center justify-between transition ${
                              selectedWallet === w.name
                                ? "border-emerald-600 bg-white ring-1 ring-emerald-600 text-gray-900"
                                : "border-gray-200 bg-white text-gray-600 hover:border-gray-300"
                            }`}
                          >
                            <span className="font-semibold">{w.name}</span>
                            <span className="text-gray-400 text-[11px]">
                              Simulated Balance: {w.bal}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* SIMULATION OUTCOME CONTROLS (Requirements 4 & 11 & 12) */}
                  <div className="mt-4 pt-3 border-t border-gray-200">
                    <div className="flex items-center justify-between bg-white px-3 py-2 rounded-xl border border-gray-200 text-xs">
                      <span className="text-gray-600 font-medium flex items-center gap-1.5">
                        <FaShieldAlt className="text-emerald-600" />
                        Simulation Mode:
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSimulateOutcome("success")}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
                            simulateOutcome === "success"
                              ? "bg-emerald-600 text-white shadow-xs"
                              : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                          }`}
                        >
                          ● Success
                        </button>
                        <button
                          type="button"
                          onClick={() => setSimulateOutcome("failure")}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
                            simulateOutcome === "failure"
                              ? "bg-red-600 text-white shadow-xs"
                              : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                          }`}
                        >
                          ● Simulate Failure
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Button & Security Footer */}
              <div className="mt-6 pt-4 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-gray-400">
                  <FaLock className="text-gray-400" />
                  <span>256-bit Sandbox Encryption • Demo Environment</span>
                </div>

                <div className="flex items-center gap-3 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={onClose}
                    className="w-1/2 sm:w-auto px-5 py-2.5 rounded-xl border border-gray-200 text-gray-600 font-medium hover:bg-gray-50 text-sm transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handlePayNow}
                    className="w-1/2 sm:w-auto px-7 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm transition shadow-md hover:shadow-lg flex items-center justify-center gap-2"
                  >
                    <span>Pay {formattedAmount}</span>
                    <span className="text-xs opacity-80">(Demo)</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
