import React from "react";
import { BsRobot } from "react-icons/bs";
import { IoSparkles } from "react-icons/io5";
import { motion } from "motion/react";
import { FcGoogle } from "react-icons/fc";
import { signInWithPopup } from "firebase/auth";
import { auth, provider } from "../utils/firebase";
import axios from "axios";
import { ServerUrl } from "../App";
import { useDispatch } from "react-redux";
import { setUserData } from "../redux/userSlice";
import { useNavigate } from "react-router-dom";

// Configure axios
axios.defaults.withCredentials = true;
axios.interceptors.request.use(
  (config) => {
    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

axios.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    return Promise.reject(error);
  },
);

function Auth({ isModel = false }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleGoogleAuth = async () => {
    try {
      console.log("🔐 Starting Google Auth...");
      console.log("🌐 API Server URL:", ServerUrl);
      console.log("📍 Frontend URL:", window.location.origin);
      console.log("🔗 Full endpoint:", ServerUrl + "/api/auth/google");

      const response = await signInWithPopup(auth, provider);
      let User = response.user;
      let name = User.displayName;
      let email = User.email;
      const idToken = await User.getIdToken();

      console.log("✅ Firebase Auth successful");
      console.log("📧 User email:", email);

      console.log("📤 Sending to backend:", {
        url: ServerUrl + "/api/auth/google",
        name,
        email,
      });

      const result = await axios.post(
        ServerUrl + "/api/auth/google",
        { name, email, idToken },
        {
          withCredentials: true,
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${idToken}`,
          },
        },
      );

      console.log("✅ Backend auth successful:", result.data);

      if (result.data.token) {
        localStorage.setItem("candiiq_token", result.data.token);
      }

      dispatch(setUserData(result.data.data || result.data));

      if (!isModel) {
        navigate("/");
      }
    } catch (error) {
      console.error("❌ Login Error Details:");
      console.error("Error type:", error.constructor.name);
      console.error("Error message:", error.message);
      console.error("Response status:", error.response?.status);
      console.error("Response data:", error.response?.data);
      console.error("Request URL:", error.request?.url);
      console.error("Request config:", error.config);
      console.error("Full error:", error);

      let errorMsg = error.message || "An unexpected error occurred";

      if (error.code?.startsWith("auth/")) {
        // Firebase client authentication errors
        switch (error.code) {
          case "auth/popup-closed-by-user":
            errorMsg = "Google sign-in popup was closed before completing sign-in.";
            break;
          case "auth/cancelled-popup-request":
            errorMsg = "Sign-in request was cancelled.";
            break;
          case "auth/popup-blocked":
            errorMsg = "Sign-in popup was blocked by your browser. Please allow popups for this site.";
            break;
          case "auth/unauthorized-domain":
            errorMsg = `The domain '${window.location.hostname}' is not authorized in Firebase Console. Please access the app via http://localhost:${window.location.port || '5174'} or add '${window.location.hostname}' to Authorized Domains in Firebase Console (Project: intellix-daf8c).`;
            break;
          default:
            errorMsg = `Google sign-in error: ${error.message}`;
        }
      } else if (error.response?.data?.message) {
        // Backend returned a specific error message
        errorMsg = error.response.data.message;
      } else if (error.response?.status === 429) {
        errorMsg = "Too many login attempts. Please wait a few minutes before trying again.";
      } else if (error.response?.status === 401 || error.response?.status === 403) {
        errorMsg = "Authentication failed. You are not authorized.";
      } else if (error.response?.status === 404) {
        errorMsg = "Backend API endpoint not found (404).";
      } else if (error.code === "ERR_NETWORK" || error.message?.includes("Network Error")) {
        errorMsg = `Cannot reach backend server at ${ServerUrl}. Verify the server is running on port 8000 and that CORS allows origin: ${window.location.origin}.`;
      } else if (!error.response) {
        errorMsg = `No response received from backend at ${ServerUrl}. Please verify the backend is active.`;
      }

      alert("Login failed: " + errorMsg);
      dispatch(setUserData(null));
    }
  };
  return (
    <div
      className={`
      w-full 
      ${isModel ? "py-4" : "min-h-screen bg-[#f3f3f3] flex items-center justify-center px-6 py-20"}
    `}
    >
      <motion.div
        initial={{ opacity: 0, y: -40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1.05 }}
        className={`
        w-full 
        ${isModel ? "max-w-md p-8 rounded-3xl" : "max-w-lg p-12 rounded-[32px]"}
        bg-white shadow-2xl border border-gray-200
      `}
      >
        <div className="flex flex-col items-center justify-center gap-3 mb-6">
          <div className="bg-[#1e1e1e] text-gray-300 p-2 rounded-[10px] shadow-sm">
            <svg
              stroke="currentColor"
              fill="none"
              strokeWidth="2"
              viewBox="0 0 24 24"
              strokeLinecap="round"
              strokeLinejoin="round"
              height="22"
              width="22"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path>
              <circle cx="12" cy="12" r="3" fill="currentColor"></circle>
            </svg>
          </div>
          <h1 className="font-serif text-2xl tracking-tight text-gray-900">
            CandiiQ AI
          </h1>
        </div>

        <h1 className="text-2xl md:text-3xl font-semibold text-center leading-snug mb-4">
          Continue with
          <span className="bg-green-100 text-green-600 px-3 py-1 rounded-full inline-flex items-center gap-2">
            <IoSparkles size={16} />
            AI Smart Interview
          </span>
        </h1>

        <p className="text-gray-500 text-center text-sm md:text-base leading-relaxed mb-8">
          Sign in to start AI-powered mock interviews, track your progress, and
          unlock detailed performance insights.
        </p>

        <motion.button
          onClick={handleGoogleAuth}
          whileHover={{ opacity: 0.9, scale: 1.03 }}
          whileTap={{ opacity: 1, scale: 0.98 }}
          className="w-full flex items-center justify-center gap-3 py-3 bg-black text-white rounded-full shadow-md "
        >
          <FcGoogle size={20} />
          Continue with Google
        </motion.button>
      </motion.div>
    </div>
  );
}

export default Auth;
