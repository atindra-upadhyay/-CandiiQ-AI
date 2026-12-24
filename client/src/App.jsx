import React from "react";
import { Route, Routes } from "react-router-dom";
import Home from "./pages/Home";
import Auth from "./pages/Auth";
import { useEffect } from "react";
import axios from "axios";
import { useDispatch } from "react-redux";
import { setUserData } from "./redux/userSlice";
import InterviewPage from "./pages/InterviewPage";
import InterviewHistory from "./pages/InterviewHistory";
import Pricing from "./pages/Pricing";
import InterviewReport from "./pages/InterviewReport";
import PaymentHistory from "./pages/PaymentHistory";

// Get API URL from environment or use default
const getServerUrl = () => {
  const envUrl = import.meta.env.VITE_API_URL?.trim();

  if (import.meta.env.PROD) {
    if (
      envUrl &&
      !/localhost|127\.0\.0\.1/i.test(envUrl) &&
      !/intellix-ai-aditya\.onrender\.com/i.test(envUrl)
    ) {
      return envUrl.replace(/\/+$/, "");
    }

    return "https://intellix-h3la.onrender.com";
  }

  return (envUrl || "http://localhost:8000").replace(/\/+$/, "");
};

export const ServerUrl = getServerUrl();

// Configure Axios defaults & global authorization interceptor
axios.defaults.baseURL = ServerUrl;
axios.defaults.withCredentials = true;

axios.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("candiiq_token");
    if (token && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

function App() {
  const dispatch = useDispatch();

  useEffect(() => {
    const getUser = async () => {
      try {
        const token = localStorage.getItem("candiiq_token");
        const headers = token ? { Authorization: `Bearer ${token}` } : {};

        const result = await axios.get(ServerUrl + "/api/user/current-user", {
          withCredentials: true,
          headers,
        });

        if (
          result.data?.authenticated !== false &&
          (result.data?.data || result.data)
        ) {
          dispatch(setUserData(result.data.data || result.data));
        } else {
          dispatch(setUserData(null));
        }
      } catch (error) {
        console.log("User fetch error:", error.message);
        dispatch(setUserData(null));
      }
    };

    getUser();
  }, [dispatch]);

  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/auth" element={<Auth />} />
      <Route path="/interview" element={<InterviewPage />} />
      <Route path="/history" element={<InterviewHistory />} />
      <Route path="/pricing" element={<Pricing />} />
      <Route path="/payments" element={<PaymentHistory />} />
      <Route path="/report/:id" element={<InterviewReport />} />
    </Routes>
  );
}

export default App;
