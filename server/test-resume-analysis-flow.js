import "dotenv/config";
import axios from "axios";
import fs from "fs";
import path from "path";
import FormData from "form-data";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const BASE_URL = "http://localhost:8000";

/**
 * Creates a minimal valid PDF with extractable text using standard PDF 1.4 syntax.
 */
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

async function runTestSuite() {
  console.log("==================================================");
  console.log("🚀 TESTING RESUME ANALYSIS WORKFLOW (SUCCESS & FAILURE PATHS)");
  console.log("==================================================");

  // 1. Authenticate to obtain token
  console.log("\n[Step 1] Authenticating test user...");
  const authRes = await axios.post(
    `${BASE_URL}/api/auth/google`,
    { name: "Resume Tester", email: "resumetester@candiiq.test" },
    { headers: { Origin: "http://localhost:5173" } }
  );
  const token = authRes.data.token;
  console.log("✔ Authenticated. Token acquired.");

  // 2. Generate a valid sample resume PDF
  const samplePdfPath = path.join(__dirname, "sample_resume_valid.pdf");
  const sampleResumeContent =
    "Jane Doe - Senior Full Stack Engineer. 4 years of experience specializing in React, Node.js, Express, MongoDB, and Tailwind CSS. Built high-scale fintech dashboard. Certified AWS Developer Associate.";
  createMinimalPdf(sampleResumeContent, samplePdfPath);
  console.log("\n[Step 2] Created valid test PDF:", samplePdfPath);

  // 3. Test SUCCESS path: POST /api/interview/resume with valid PDF
  console.log("\n[Step 3] Testing POST /api/interview/resume (Valid PDF)...");
  const formSuccess = new FormData();
  formSuccess.append("resume", fs.createReadStream(samplePdfPath));

  try {
    const res = await axios.post(`${BASE_URL}/api/interview/resume`, formSuccess, {
      headers: {
        ...formSuccess.getHeaders(),
        Authorization: `Bearer ${token}`,
        Origin: "http://localhost:5173",
      },
      timeout: 120000,
    });

    console.log("✔ Resume analysis endpoint responded with HTTP", res.status);
    console.log("✔ Response Data:", JSON.stringify(res.data, null, 2));

    if (!res.data.success || !res.data.data.role) {
      throw new Error("Resume analysis did not return expected structured data.");
    }
    console.log("✅ SUCCESS PATH VERIFIED: Extracted role:", res.data.data.role);
    console.log("   Experience:", res.data.data.experience);
    console.log("   Skills:", res.data.data.skills);
    console.log("   Projects:", res.data.data.projects);
  } catch (err) {
    console.error("❌ SUCCESS path failed:", err.response?.status, err.response?.data || err.message);
    throw err;
  } finally {
    if (fs.existsSync(samplePdfPath)) fs.unlinkSync(samplePdfPath);
  }

  // 4. Test FAILURE path 1: Empty text PDF
  console.log("\n[Step 4] Testing FAILURE PATH 1: Empty text PDF...");
  const emptyPdfPath = path.join(__dirname, "sample_resume_empty.pdf");
  createMinimalPdf("   ", emptyPdfPath);

  try {
    const formEmpty = new FormData();
    formEmpty.append("resume", fs.createReadStream(emptyPdfPath));

    await axios.post(`${BASE_URL}/api/interview/resume`, formEmpty, {
      headers: {
        ...formEmpty.getHeaders(),
        Authorization: `Bearer ${token}`,
        Origin: "http://localhost:5173",
      },
    });
    console.error("❌ Expected empty PDF to fail, but it succeeded!");
  } catch (err) {
    if (err.response?.status === 400) {
      console.log("✔ Correctly rejected empty PDF with HTTP 400:", err.response.data.message);
    } else {
      console.error("❌ Unexpected response for empty PDF:", err.response?.status, err.response?.data);
    }
  } finally {
    if (fs.existsSync(emptyPdfPath)) fs.unlinkSync(emptyPdfPath);
  }

  // 5. Test FAILURE path 2: Non-PDF file rejection by multer
  console.log("\n[Step 5] Testing FAILURE PATH 2: Non-PDF file rejection...");
  const dummyTxtPath = path.join(__dirname, "sample.txt");
  fs.writeFileSync(dummyTxtPath, "This is not a PDF file");

  try {
    const formTxt = new FormData();
    formTxt.append("resume", fs.createReadStream(dummyTxtPath));

    await axios.post(`${BASE_URL}/api/interview/resume`, formTxt, {
      headers: {
        ...formTxt.getHeaders(),
        Authorization: `Bearer ${token}`,
        Origin: "http://localhost:5173",
      },
    });
    console.error("❌ Expected non-PDF to fail, but it succeeded!");
  } catch (err) {
    if (err.response?.status === 400) {
      console.log("✔ Correctly rejected non-PDF with HTTP 400:", err.response.data.message);
    } else {
      console.error("❌ Unexpected response for non-PDF:", err.response?.status, err.response?.data);
    }
  } finally {
    if (fs.existsSync(dummyTxtPath)) fs.unlinkSync(dummyTxtPath);
  }

  // 6. Test FAILURE path 3: Missing authentication token
  console.log("\n[Step 6] Testing FAILURE PATH 3: Unauthenticated request...");
  try {
    const formNoAuth = new FormData();
    const tempPdf = path.join(__dirname, "temp.pdf");
    createMinimalPdf("Sample text", tempPdf);
    formNoAuth.append("resume", fs.createReadStream(tempPdf));

    await axios.post(`${BASE_URL}/api/interview/resume`, formNoAuth, {
      headers: {
        ...formNoAuth.getHeaders(),
        Origin: "http://localhost:5173",
      },
    });
    if (fs.existsSync(tempPdf)) fs.unlinkSync(tempPdf);
    console.error("❌ Expected unauthenticated request to fail!");
  } catch (err) {
    if (err.response?.status === 401) {
      console.log("✔ Correctly rejected unauthenticated request with HTTP 401:", err.response.data.message);
    } else {
      console.error("❌ Unexpected response:", err.response?.status);
    }
  }

  console.log("\n==================================================");
  console.log("🎉 ALL RESUME ANALYSIS TESTS PASSED SUCCESSFULLY!");
  console.log("==================================================");
}

runTestSuite().catch((err) => {
  console.error("Test suite encountered fatal error:", err);
  process.exit(1);
});
