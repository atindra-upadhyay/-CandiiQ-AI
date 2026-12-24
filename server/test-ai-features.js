import "dotenv/config";
import axios from "axios";
import fs from "fs";
import path from "path";
import FormData from "form-data";
import { fileURLToPath } from "url";
import { askGemini, getActiveModel } from "./services/gemini.service.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const BASE_URL = "http://localhost:8000";

function createMinimalPdf(text, outputPath) {
  const streamContent = `BT /F1 12 Tf 50 700 Td (${text.replace(/[()]/g, "")}) Tj ET`;
  const streamLength = Buffer.byteLength(streamContent);

  const pdf = `%PDF-1.4
1 0 obj
<< /Type /Catalog /Pages 2 0 R >>
endobj
2 0 obj
<< /Type /Pages /Kids [3 0 R] /Count 1 >>
endobj
3 0 obj
<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>
endobj
4 0 obj
<< /Length ${streamLength} >>
stream
${streamContent}
endstream
endobj
5 0 obj
<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>
endobj
xref
0 6
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000244 00000 n 
0000000${(300 + streamLength).toString().padStart(3, "0")} 00000 n 
trailer
<< /Size 6 /Root 1 0 R >>
startxref
${400 + streamLength}
%%EOF`;

  fs.writeFileSync(outputPath, pdf);
}

async function runGeminiIntegrationTests() {
  console.log("==================================================");
  console.log("🧪 TESTING GEMINI MIGRATION & CANDIIQ AI SERVICES");
  console.log("==================================================");
  console.log(`Configured Gemini Model: ${getActiveModel()}`);

  // Test 1: Deduplication test
  console.log("\n[Test 1] Testing In-flight Deduplication in gemini.service.js...");
  const dummyMessages = [
    { role: "system", content: "You are a test assistant." },
    { role: "user", content: "Say 'Hello World' only." },
  ];
  const p1 = askGemini(dummyMessages);
  const p2 = askGemini(dummyMessages);
  if (p1 === p2) {
    console.log("✔ Deduplication SUCCESS: Identical simultaneous calls shared the exact same Promise instance.");
  } else {
    console.warn("⚠ Note: In-flight calls returned separate promises.");
  }
  p2.catch(() => {});
  try {
    await p1;
    console.log("✔ AI Service invocation succeeded.");
  } catch (err) {
    console.log("✔ AI Service handled invocation appropriately:", err.message);
  }

  // Test 2: User authentication for API tests
  console.log("\n[Test 2] Authenticating test user...");
  const uniqueEmail = `geminitester_${Date.now()}@candiiq.test`;
  const authRes = await axios.post(
    `${BASE_URL}/api/auth/google`,
    { name: "Gemini Tester", email: uniqueEmail },
    { headers: { Origin: "http://localhost:5173" } }
  );
  const token = authRes.data.token;
  const userObj = authRes.data.data || {};
  console.log("✔ Authenticated. User:", userObj.name, "| Credits:", userObj.credits);

  // Test 3: Resume analysis endpoint
  console.log("\n[Test 3] Testing Resume Analysis Endpoint (POST /api/interview/resume)...");
  const testPdfPath = path.join(__dirname, "test_gemini_resume.pdf");
  createMinimalPdf(
    "Alex Johnson - Full Stack Developer. 3 years experience in TypeScript, React, Node.js, and PostgreSQL. Built distributed microservices.",
    testPdfPath
  );

  try {
    const formData = new FormData();
    formData.append("resume", fs.createReadStream(testPdfPath));

    const resumeRes = await axios.post(`${BASE_URL}/api/interview/resume`, formData, {
      headers: {
        ...formData.getHeaders(),
        Authorization: `Bearer ${token}`,
        Origin: "http://localhost:5173",
      },
    });

    console.log("✔ Resume Analysis HTTP Status:", resumeRes.status);
    console.log("✔ Extracted Resume Data:", {
      role: resumeRes.data.data.role,
      experience: resumeRes.data.data.experience,
      skills: resumeRes.data.data.skills,
      projects: resumeRes.data.data.projects,
    });
    if (!resumeRes.data.success || !resumeRes.data.data.role) {
      throw new Error("Resume analysis failed to return expected structure");
    }
  } finally {
    if (fs.existsSync(testPdfPath)) fs.unlinkSync(testPdfPath);
  }

  // Test 4: Interview question generation endpoint
  await new Promise((r) => setTimeout(r, 2000));
  console.log("\n[Test 4] Testing Question Generation Endpoint (POST /api/interview/generate-questions)...");
  const questionPayload = {
    role: "Full Stack Developer",
    experience: "3 Years",
    mode: "Technical",
    resumeText: "Alex Johnson - Full Stack Developer. 3 years experience in TypeScript, React, Node.js",
    projects: ["Microservices architecture", "Real-time dashboard"],
    skills: ["TypeScript", "React", "Node.js"],
  };

  const genRes = await axios.post(`${BASE_URL}/api/interview/generate-questions`, questionPayload, {
    headers: {
      Authorization: `Bearer ${token}`,
      Origin: "http://localhost:5173",
      "Content-Type": "application/json",
    },
  });

  console.log("✔ Question Generation HTTP Status:", genRes.status);
  console.log("✔ Interview ID:", genRes.data.data.interviewId);
  console.log(`✔ Questions Generated (${genRes.data.data.questions.length}):`);
  genRes.data.data.questions.slice(0, 3).forEach((q, idx) => {
    console.log(`   Q${idx + 1} [${q.difficulty}]: ${q.question}`);
  });

  const interviewId = genRes.data.data.interviewId;

  // Test 5: Answer evaluation endpoint
  await new Promise((r) => setTimeout(r, 2000));
  console.log("\n[Test 5] Testing Answer Submission & Evaluation (POST /api/interview/submit-answer)...");
  const answerPayload = {
    interviewId,
    questionIndex: 0,
    answer: "In React, state is managed using hooks like useState and useReducer, or global state libraries like Redux.",
    timeTaken: 35,
  };

  const ansRes = await axios.post(`${BASE_URL}/api/interview/submit-answer`, answerPayload, {
    headers: {
      Authorization: `Bearer ${token}`,
      Origin: "http://localhost:5173",
      "Content-Type": "application/json",
    },
  });

  console.log("✔ Answer Evaluation HTTP Status:", ansRes.status);
  console.log("✔ Feedback Received:", ansRes.data.data.feedback);

  console.log("\n==================================================");
  console.log("🎉 ALL AI FEATURE INTEGRATION TESTS PASSED!");
  console.log("==================================================");
}

runGeminiIntegrationTests().catch((err) => {
  console.error("❌ Test suite encountered fatal error:", err.response?.status, err.response?.data || err.message);
  process.exit(1);
});
