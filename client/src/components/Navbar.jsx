import React from "react";
import { useDispatch, useSelector } from "react-redux";
import { motion } from "motion/react";
import { BsCoin, BsClockHistory } from "react-icons/bs";
import { HiOutlineLogout } from "react-icons/hi";
import { FaUserAstronaut } from "react-icons/fa";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { ServerUrl } from "../App";
import { setUserData } from "../redux/userSlice";
import AuthModel from "./AuthModel";
function Navbar() {
  const { userData } = useSelector((state) => state.user);
  const [showCreditPopup, setShowCreditPopup] = useState(false);
  const [showUserPopup, setShowUserPopup] = useState(false);
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [showAuth, setShowAuth] = useState(false);

  const handleLogout = async () => {
    try {
      localStorage.removeItem("candiiq_token");
      await axios.get(ServerUrl + "/api/auth/logout", {
        withCredentials: true,
      });
      dispatch(setUserData(null));
      setShowCreditPopup(false);
      setShowUserPopup(false);
      navigate("/");
    } catch (error) {
      console.log(error);
    }
  };
  return (
    <div className="bg-[#f3f3f3] flex justify-center px-4 pt-6">
      <motion.div
        initial={{ opacity: 0, y: -40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="w-full max-w-6xl bg-white rounded-[24px] shadow-sm border border-gray-200 px-8 py-4 flex justify-between items-center relative"
      >
        <div onClick={() => navigate("/")} className="flex items-center gap-3 cursor-pointer group">
          <div className="bg-[#1e1e1e] text-gray-300 p-2 rounded-[10px] shadow-sm group-hover:scale-105 transition-transform">
            <svg stroke="currentColor" fill="none" strokeWidth="2" viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round" height="22" width="22" xmlns="http://www.w3.org/2000/svg">
              <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path>
              <circle cx="12" cy="12" r="3" fill="currentColor"></circle>
            </svg>
          </div>
          <h1 className="font-serif text-2xl tracking-tight text-gray-900 hidden md:block group-hover:opacity-80 transition-opacity">CandiiQ AI</h1>
        </div>

        <div className="flex items-center gap-6 relative">
          <div className="relative">
            <button
              onClick={() => {
                if (!userData) {
                  setShowAuth(true);
                  return;
                }
                setShowCreditPopup(!showCreditPopup);
                setShowUserPopup(false);
              }}
              className="flex items-center gap-2 bg-[#fffbf2] border border-[#f5b841] px-4 py-1.5 rounded-full hover:bg-[#ffeed1] transition shadow-sm"
            >
              <div className="w-5 h-5 bg-[#f58f00] rounded-full flex items-center justify-center">
                <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
              </div>
              <span className="font-medium text-[#8c4600] text-lg">
                {userData?.credits?.toLocaleString() || 0}
              </span>
              <span className="text-[#a66324] text-sm">credits</span>
            </button>

            {showCreditPopup && (
              <div className="absolute right-[-50px] mt-3 w-64 bg-white shadow-xl border border-gray-200 rounded-xl p-5 z-50">
                <p className="text-sm text-gray-600 mb-3">
                  Need more credits to continue interviews?
                </p>
                <div className="space-y-2">
                  <button
                    onClick={() => {
                      setShowCreditPopup(false);
                      navigate("/pricing");
                    }}
                    className="w-full bg-black text-white py-2 rounded-lg text-sm hover:opacity-90 transition font-medium"
                  >
                    Buy more credits
                  </button>
                  <button
                    onClick={() => {
                      setShowCreditPopup(false);
                      navigate("/payments");
                    }}
                    className="w-full bg-gray-50 text-gray-700 border border-gray-200 py-1.5 rounded-lg text-xs hover:bg-gray-100 transition font-medium"
                  >
                    💳 Demo Payment Dashboard
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="relative">
            <button
              onClick={() => {
                if (!userData) {
                  setShowAuth(true);
                  return;
                }
                setShowUserPopup(!showUserPopup);
                setShowCreditPopup(false);
              }}
              className="w-9 h-9 bg-black text-white rounded-full flex items-center justify-center font-semibold"
            >
              {userData ? (
                userData?.name?.slice(0, 1).toUpperCase() || "U"
              ) : (
                <FaUserAstronaut size={16} />
              )}
            </button>

            {showUserPopup && (
              <div className="absolute right-0 mt-3 w-60 bg-white shadow-2xl border border-gray-100 rounded-2xl overflow-hidden z-50 py-2">
                <div className="px-4 py-3 border-b border-gray-100 mb-2 bg-gray-50/50">
                  <p className="text-sm font-semibold text-gray-800 truncate">
                    {userData?.name}
                  </p>
                  <p className="text-xs text-gray-500 truncate mt-0.5">
                    {userData?.email || "User Account"}
                  </p>
                </div>

                <div className="px-2 space-y-1">
                  <button
                    onClick={() => {
                      navigate("/history");
                      setShowUserPopup(false);
                    }}
                    className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-gray-600 font-medium hover:bg-gray-50 hover:text-gray-900 rounded-xl transition-colors"
                  >
                    <BsClockHistory className="text-gray-400" size={16} />
                    Interview History
                  </button>
                  <button
                    onClick={() => {
                      navigate("/payments");
                      setShowUserPopup(false);
                    }}
                    className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-gray-600 font-medium hover:bg-gray-50 hover:text-gray-900 rounded-xl transition-colors"
                  >
                    <BsCoin className="text-amber-500" size={16} />
                    Payment History
                  </button>
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-red-600 font-medium hover:bg-red-50 rounded-xl transition-colors"
                  >
                    <HiOutlineLogout className="text-red-500" size={16} />
                    Logout
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </motion.div>

      {showAuth && <AuthModel onClose={() => setShowAuth(false)} />}
    </div>
  );
}

export default Navbar;
