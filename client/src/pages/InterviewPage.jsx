import React from "react";
import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import Step1SetUp from "../components/Step1SetUp";
import Step2Interview from "../components/Step2Interview";
import Step3Report from "../components/Step3Report";
import AuthModel from "../components/AuthModel";

function InterviewPage() {
  const { userData } = useSelector((state) => state.user);
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [interviewData, setInterviewData] = useState(null);
  const [showAuth, setShowAuth] = useState(() => !userData);

  useEffect(() => {
    setShowAuth(!userData);
  }, [userData]);

  if (showAuth) {
    return <AuthModel onClose={() => navigate("/")} />;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {step === 1 && (
        <Step1SetUp
          onStart={(data) => {
            setInterviewData(data);
            setStep(2);
          }}
        />
      )}

      {step === 2 && (
        <Step2Interview
          interviewData={interviewData}
          onFinish={(report) => {
            setInterviewData(report);
            setStep(3);
          }}
        />
      )}

      {step === 3 && <Step3Report report={interviewData} />}
    </div>
  );
}

export default InterviewPage;
