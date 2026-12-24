import React from "react";

function Footer() {
  return (
    <div className="bg-[#f3f3f3] flex justify-center px-4 pb-10 py-4 pt-10">
      <div className="w-full max-w-6xl bg-white rounded-[24px] shadow-sm border border-gray-200 py-8 px-3 text-center">
          <div className="flex justify-center items-center gap-3 mb-3">
            <div className="bg-[#1e1e1e] text-gray-300 p-2 rounded-[10px] shadow-sm">
              <svg stroke="currentColor" fill="none" strokeWidth="2" viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round" height="20" width="20" xmlns="http://www.w3.org/2000/svg">
                <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path>
                <circle cx="12" cy="12" r="3" fill="currentColor"></circle>
              </svg>
            </div>
            <h1 className="font-serif text-xl tracking-tight text-gray-900">CandiiQ AI</h1>
          </div>
        <p className="text-gray-500 text-sm max-w-xl mx-auto mb-6">
          AI-Powered Smart Interview Platform designed to improve
          communication skills, technical depth and professional confidence.
        </p>

        <div className="border-t border-gray-100 pt-6 mt-2 flex flex-col md:flex-row items-center justify-center gap-2 md:gap-6 text-sm text-gray-500">
          <p>© {new Date().getFullYear()} CandiiQ AI. All rights reserved.</p>
          <span className="hidden md:inline text-gray-300">|</span>
          <p className="font-medium text-gray-600">
            Made by Atindra Upadhyay
          </p>
        </div>
      </div>
    </div>
  );
}

export default Footer;
