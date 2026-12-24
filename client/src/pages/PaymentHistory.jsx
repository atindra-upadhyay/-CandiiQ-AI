import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { ServerUrl } from "../App";
import {
  FaArrowLeft,
  FaCopy,
  FaCheck,
  FaSearch,
  FaFilter,
  FaCreditCard,
  FaUniversity,
  FaWallet,
  FaCoins,
  FaReceipt,
  FaTimes,
  FaShieldAlt,
  FaSyncAlt,
} from "react-icons/fa";
import { BsQrCodeScan } from "react-icons/bs";

export default function PaymentHistory() {
  const navigate = useNavigate();
  const [payments, setPayments] = useState([]);
  const [summary, setSummary] = useState({
    totalCreditsPurchased: 0,
    totalSimulatedAmount: 0,
    totalTransactions: 0,
    successfulCount: 0,
    failedCount: 0,
    successRate: 0,
  });
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all"); // 'all' | 'paid' | 'failed' | 'created'
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedReceipt, setSelectedReceipt] = useState(null);
  const [copiedId, setCopiedId] = useState(null);

  const fetchPayments = async () => {
    try {
      setLoading(true);
      const res = await axios.get(ServerUrl + "/api/payment/history", {
        withCredentials: true,
      });

      if (res.data?.success) {
        setPayments(res.data.data?.payments || []);
        setSummary(
          res.data.data?.summary || {
            totalCreditsPurchased: 0,
            totalSimulatedAmount: 0,
            totalTransactions: 0,
            successfulCount: 0,
            failedCount: 0,
            successRate: 0,
          },
        );
      }
    } catch (err) {
      console.error("Failed to load payment history:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayments();
  }, []);

  const handleCopy = (text, id) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Filter transactions
  const filteredPayments = payments.filter((item) => {
    const matchesStatus =
      statusFilter === "all" || item.status === statusFilter;

    const term = searchTerm.toLowerCase();
    const matchesSearch =
      !term ||
      (item.razorpayPaymentId &&
        item.razorpayPaymentId.toLowerCase().includes(term)) ||
      (item.razorpayOrderId &&
        item.razorpayOrderId.toLowerCase().includes(term)) ||
      (item.planId && item.planId.toLowerCase().includes(term));

    return matchesStatus && matchesSearch;
  });

  // Get icon for payment method
  const getMethodIcon = (method) => {
    switch (method?.toLowerCase()) {
      case "card":
        return <FaCreditCard className="text-blue-500" />;
      case "netbanking":
        return <FaUniversity className="text-indigo-500" />;
      case "wallet":
        return <FaWallet className="text-purple-500" />;
      case "upi":
      default:
        return <BsQrCodeScan className="text-emerald-500" />;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-emerald-50/30 to-gray-100 py-12 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate("/")}
              className="p-3 rounded-2xl bg-white shadow-xs border border-gray-200 hover:shadow-md transition text-gray-700"
              title="Return to Home"
            >
              <FaArrowLeft />
            </button>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">
                  Demo Payment Dashboard
                </h1>
                <span className="bg-amber-100 text-amber-800 border border-amber-300 text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full">
                  Sandbox
                </span>
              </div>
              <p className="text-sm text-gray-500 mt-1">
                Real-time tracking of simulated transactions, orders, and credit allocations.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            <button
              onClick={fetchPayments}
              className="p-2.5 rounded-xl bg-white border border-gray-200 text-gray-600 hover:bg-gray-50 text-sm font-medium transition shadow-xs flex items-center gap-2"
              title="Refresh Transactions"
            >
              <FaSyncAlt className={loading ? "animate-spin" : ""} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <button
              onClick={() => navigate("/pricing")}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition shadow-sm hover:shadow flex items-center gap-2"
            >
              <FaCoins />
              <span>Buy More Credits</span>
            </button>
          </div>
        </div>

        {/* Demo Mode Notice Banner (Req 2, 10, 14) */}
        <div className="bg-white border-l-4 border-amber-500 rounded-2xl p-4 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-sm text-gray-700">
            <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
              <FaShieldAlt size={16} />
            </div>
            <div>
              <p className="font-semibold text-gray-900">
                Simulated Payment Gateway (No Real Financial Transactions)
              </p>
              <p className="text-xs text-gray-500">
                All records shown here are created in local DEMO TEST MODE. No actual credit card, banking, or UPI PIN data is stored or processed.
              </p>
            </div>
          </div>
          <span className="text-xs font-mono text-amber-700 bg-amber-50 px-3 py-1 rounded-lg border border-amber-200 shrink-0">
            Gateway: Simulated Mock API
          </span>
        </div>

        {/* Summary Metric Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                Credits Purchased
              </span>
              <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <FaCoins size={14} />
              </div>
            </div>
            <p className="text-2xl font-bold text-gray-900 mt-2">
              +{summary.totalCreditsPurchased.toLocaleString()}
            </p>
            <span className="text-[11px] text-emerald-600 font-medium">
              Active AI Interview Credits
            </span>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                Simulated Spent
              </span>
              <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                ₹
              </div>
            </div>
            <p className="text-2xl font-bold text-gray-900 mt-2">
              ₹{summary.totalSimulatedAmount.toLocaleString()}
            </p>
            <span className="text-[11px] text-gray-400">
              0 real INR billed
            </span>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                Total Transactions
              </span>
              <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
                <FaReceipt size={14} />
              </div>
            </div>
            <p className="text-2xl font-bold text-gray-900 mt-2">
              {summary.totalTransactions}
            </p>
            <span className="text-[11px] text-gray-400">
              {summary.successfulCount} Paid • {summary.failedCount} Failed
            </span>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                Simulation Health
              </span>
              <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                %
              </div>
            </div>
            <p className="text-2xl font-bold text-emerald-600 mt-2">
              {summary.successRate}%
            </p>
            <span className="text-[11px] text-gray-400">
              Success Rate in Test Sandbox
            </span>
          </div>
        </div>

        {/* Filter and Search Bar */}
        <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          {/* Status Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
            {[
              { id: "all", label: "All Records" },
              { id: "paid", label: "Paid (Success)" },
              { id: "failed", label: "Failed (Declined)" },
              { id: "created", label: "Created (Pending)" },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition shrink-0 ${
                  statusFilter === tab.id
                    ? "bg-gray-900 text-white shadow-xs"
                    : "text-gray-600 hover:bg-gray-100"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search Input */}
          <div className="relative min-w-[260px]">
            <FaSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-xs" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by Demo ID, Order ID..."
              className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 text-gray-700"
            />
          </div>
        </div>

        {/* Transactions Table / List */}
        {loading ? (
          <div className="bg-white p-12 rounded-3xl border border-gray-200 shadow-xs text-center">
            <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
            <p className="text-sm text-gray-500">Loading simulated records...</p>
          </div>
        ) : filteredPayments.length === 0 ? (
          <div className="bg-white p-16 rounded-3xl border border-gray-200 shadow-xs text-center space-y-4">
            <div className="w-16 h-16 bg-gray-100 text-gray-400 rounded-full flex items-center justify-center mx-auto text-2xl">
              💳
            </div>
            <div>
              <h3 className="text-lg font-bold text-gray-800">
                No simulated transactions found
              </h3>
              <p className="text-sm text-gray-500 max-w-md mx-auto mt-1">
                {searchTerm || statusFilter !== "all"
                  ? "No transactions match your current search and filter criteria."
                  : "You haven't initiated any demo payments yet. Try the demo checkout on the Pricing page."}
              </p>
            </div>
            <button
              onClick={() => navigate("/pricing")}
              className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-xl transition shadow"
            >
              Test Demo Checkout Now
            </button>
          </div>
        ) : (
          <div className="bg-white rounded-3xl border border-gray-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50/80 border-b border-gray-200 text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                    <th className="py-3.5 px-5">Demo Transaction ID</th>
                    <th className="py-3.5 px-4">Plan & Credits</th>
                    <th className="py-3.5 px-4">Amount</th>
                    <th className="py-3.5 px-4">Method</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">Date & Time</th>
                    <th className="py-3.5 px-5 text-right">Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-xs">
                  {filteredPayments.map((item) => {
                    const isPaid = item.status === "paid";
                    const isFailed = item.status === "failed";
                    const displayId =
                      item.razorpayPaymentId || item.razorpayOrderId;

                    return (
                      <tr
                        key={item._id}
                        className="hover:bg-gray-50/80 transition-colors"
                      >
                        {/* Transaction ID */}
                        <td className="py-4 px-5">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-medium text-gray-800">
                              {displayId ? displayId.slice(0, 16) + "..." : "DEMO_ID"}
                            </span>
                            <button
                              onClick={() => handleCopy(displayId, item._id)}
                              className="text-gray-400 hover:text-gray-700 transition"
                              title="Copy ID"
                            >
                              {copiedId === item._id ? (
                                <FaCheck className="text-emerald-500" size={11} />
                              ) : (
                                <FaCopy size={11} />
                              )}
                            </button>
                          </div>
                          <span className="text-[10px] font-mono text-gray-400 block mt-0.5">
                            Order: {item.razorpayOrderId ? item.razorpayOrderId.slice(0, 15) + "..." : "N/A"}
                          </span>
                        </td>

                        {/* Plan & Credits */}
                        <td className="py-4 px-4">
                          <p className="font-semibold text-gray-900 capitalize">
                            {item.planId} Pack
                          </p>
                          <span className="text-emerald-600 font-medium text-[11px]">
                            +{item.credits} Credits
                          </span>
                        </td>

                        {/* Amount */}
                        <td className="py-4 px-4 font-bold text-gray-800">
                          ₹{item.amount}
                        </td>

                        {/* Method */}
                        <td className="py-4 px-4">
                          <div className="flex items-center gap-1.5 text-gray-700">
                            {getMethodIcon(item.paymentMethod)}
                            <span className="capitalize font-medium text-[11px]">
                              {item.paymentMethod || "UPI"}
                            </span>
                          </div>
                          {item.paymentMethodDetails?.bankName && (
                            <span className="text-[10px] text-gray-400 block">
                              {item.paymentMethodDetails.bankName}
                            </span>
                          )}
                          {item.paymentMethodDetails?.upiApp && (
                            <span className="text-[10px] text-gray-400 block">
                              {item.paymentMethodDetails.upiApp}
                            </span>
                          )}
                        </td>

                        {/* Status */}
                        <td className="py-4 px-4">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                              isPaid
                                ? "bg-emerald-100 text-emerald-800"
                                : isFailed
                                  ? "bg-red-100 text-red-800"
                                  : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                isPaid
                                  ? "bg-emerald-500"
                                  : isFailed
                                    ? "bg-red-500"
                                    : "bg-amber-500"
                              }`}
                            ></span>
                            {item.status.toUpperCase()}
                          </span>
                        </td>

                        {/* Date */}
                        <td className="py-4 px-4 text-gray-500">
                          <p className="font-medium text-gray-700">
                            {new Date(item.createdAt).toLocaleDateString()}
                          </p>
                          <span className="text-[10px] text-gray-400">
                            {new Date(item.createdAt).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </td>

                        {/* View Receipt Action */}
                        <td className="py-4 px-5 text-right">
                          <button
                            onClick={() => setSelectedReceipt(item)}
                            className="px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-100 text-gray-700 text-xs font-medium transition"
                          >
                            Receipt
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Demo Receipt Modal */}
        {selectedReceipt && (
          <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <div className="bg-white rounded-3xl shadow-2xl border border-gray-200 max-w-md w-full p-6 relative">
              <button
                onClick={() => setSelectedReceipt(null)}
                className="absolute top-5 right-5 text-gray-400 hover:text-black p-1 rounded-full"
              >
                <FaTimes size={16} />
              </button>

              <div className="text-center pb-4 border-b border-gray-100">
                <span className="bg-emerald-100 text-emerald-800 text-[10px] font-extrabold uppercase tracking-widest px-2.5 py-0.5 rounded-full">
                  Demo Simulated Receipt
                </span>
                <h3 className="text-xl font-bold text-gray-900 mt-2">
                  CandiiQ AI Prep
                </h3>
                <p className="text-xs text-gray-400">
                  Simulated Payment Record • Test Environment
                </p>
              </div>

              <div className="py-4 space-y-3 text-xs">
                <div className="flex justify-between items-center">
                  <span className="text-gray-400">Status</span>
                  <span
                    className={`font-semibold capitalize px-2 py-0.5 rounded-md ${
                      selectedReceipt.status === "paid"
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-red-100 text-red-800"
                    }`}
                  >
                    {selectedReceipt.status}
                  </span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-gray-400">Demo Transaction ID</span>
                  <span className="font-mono font-medium text-gray-800">
                    {selectedReceipt.razorpayPaymentId || "None"}
                  </span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-gray-400">Demo Order ID</span>
                  <span className="font-mono text-gray-800">
                    {selectedReceipt.razorpayOrderId}
                  </span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-gray-400">Selected Plan</span>
                  <span className="font-semibold text-gray-800 capitalize">
                    {selectedReceipt.planId} Pack
                  </span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-gray-400">Credits Credited</span>
                  <span className="font-bold text-emerald-600">
                    +{selectedReceipt.credits} Credits
                  </span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-gray-400">Payment Method</span>
                  <span className="capitalize text-gray-800">
                    {selectedReceipt.paymentMethod || "UPI"}
                  </span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-gray-400">Date & Time</span>
                  <span className="text-gray-800">
                    {new Date(selectedReceipt.createdAt).toLocaleString()}
                  </span>
                </div>

                <div className="pt-3 border-t border-gray-100 flex justify-between items-center">
                  <span className="text-sm font-bold text-gray-900">
                    Simulated Amount
                  </span>
                  <span className="text-xl font-extrabold text-emerald-600">
                    ₹{selectedReceipt.amount}
                  </span>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-gray-100">
                <button
                  onClick={() => setSelectedReceipt(null)}
                  className="w-full py-2.5 rounded-xl bg-gray-900 text-white font-medium text-xs hover:bg-black transition"
                >
                  Close Receipt
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
