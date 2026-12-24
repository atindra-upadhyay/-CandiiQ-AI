import fs from "fs";
import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.mjs";
import { askAi } from "../services/gemini.service.js";
import User from "../models/user.model.js";
import Interview from "../models/interview.model.js";
import { AppError, asyncHandler } from "../utils/errorHandler.js";
import validator from "validator";

export const analyzeResume = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new AppError("Resume file is required", 400);
  }

  const filepath = req.file.path;

  const cleanupFile = async () => {
    if (filepath && fs.existsSync(filepath)) {
      try {
        await fs.promises.unlink(filepath);
      } catch (err) {
        console.warn("Notice: could not unlink temporary upload file:", err.message);
      }
    }
  };

  try {
    let pdf;
    try {
      const fileBuffer = await fs.promises.readFile(filepath);
      const uint8Array = new Uint8Array(fileBuffer);
      pdf = await pdfjsLib.getDocument({ data: uint8Array }).promise;
    } catch (pdfErr) {
      throw new AppError("Invalid or corrupted PDF file. Please ensure you upload a valid PDF.", 400);
    }

    let resumeText = "";
    const maxPages = Math.min(pdf.numPages, 10);

    for (let pageNum = 1; pageNum <= maxPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const content = await page.getTextContent();
      const pageText = content.items.map((item) => item.str).join(" ");
      resumeText += pageText + "\n";
    }

    resumeText = resumeText.replace(/\s+/g, " ").trim();

    if (!resumeText || resumeText.length < 20) {
      throw new AppError(
        "Unable to extract readable text from this PDF. Please ensure the resume contains selectable text (not scanned images or empty pages).",
        400
      );
    }

    const messages = [
      {
        role: "system",
        content: `You are an expert technical recruiter. Extract structured data from the provided resume text. Return ONLY valid JSON matching this exact structure:
{
  "role": "string (The single most relevant job title, e.g. 'Frontend Developer')",
  "experience": "string (Total years of experience, e.g. '3 Years' or 'Fresher')",
  "projects": ["string (A concise 5-10 word summary of the most impressive project)", "string (Another concise project summary)"],
  "skills": ["string (Top technical skill 1)", "string (Top technical skill 2)"],
  "certifications": ["string (Name of top certification, e.g. 'AWS Certified Developer')"]
}
Limit projects to max 3 items. Limit skills to max 8 items. Limit certifications to max 3 items. Be extremely concise.`,
      },
      {
        role: "user",
        content: resumeText.substring(0, 4000),
      },
    ];

    const aiResponse = await askAi(messages);
    let cleanJson = aiResponse.replace(/```json|```/g, "").trim();
    const jsonMatch = cleanJson.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      cleanJson = jsonMatch[0];
    }

    let parsed;
    try {
      parsed = JSON.parse(cleanJson);
    } catch {
      throw new AppError("AI response could not be parsed as structured JSON. Please retry.", 502);
    }

    await cleanupFile();

    res.json({
      success: true,
      data: {
        role: parsed.role || "",
        experience: parsed.experience || "",
        projects: Array.isArray(parsed.projects) ? parsed.projects : [],
        skills: Array.isArray(parsed.skills) ? parsed.skills : [],
        certifications: Array.isArray(parsed.certifications) ? parsed.certifications : [],
        resumeText,
      },
    });
  } catch (error) {
    await cleanupFile();
    if (error.statusCode) {
      throw error;
    }
    throw new AppError(`Resume analysis failed: ${error.message}`, 500);
  }
});

export const generateQuestion = asyncHandler(async (req, res) => {
  let { role, experience, mode, resumeText, projects, skills } = req.body;

  role = validator.trim(role || "");
  experience = validator.trim(experience || "");
  mode = validator.trim(mode || "");

  if (!role || !experience || !mode) {
    throw new AppError("Role, Experience, and Mode are required.", 400);
  }

  const user = await User.findById(req.userId);

  if (!user) {
    throw new AppError("User not found", 404);
  }

  if (user.credits < 50) {
    throw new AppError("Insufficient credits. Minimum 50 required.", 400);
  }

  const projectText =
    Array.isArray(projects) && projects.length ? projects.join(", ") : "None";

  const skillsText =
    Array.isArray(skills) && skills.length ? skills.join(", ") : "None";

  const safeResume = validator.escape(
    (resumeText || "").trim().substring(0, 2000),
  );

  const userPrompt = `
Role: ${validator.escape(role)}
Experience: ${validator.escape(experience)}
InterviewMode: ${validator.escape(mode)}
Projects: ${projectText}
Skills: ${skillsText}
Resume: ${safeResume}`;

  if (!userPrompt.trim()) {
    throw new AppError("Invalid interview setup", 400);
  }

  const messages = [
    {
      role: "system",
      content: `You are a professional interviewer. Generate exactly 10 interview questions.
Rules:
- Each question must be 15-25 words
- Each question must be a single sentence
- Do NOT number them
- Do NOT add explanations
- One question per line only
- Keep language simple and conversational

Difficulty progression: 3 easy, 4 medium, 3 hard`,
    },
    {
      role: "user",
      content: userPrompt,
    },
  ];

  try {
    const aiResponse = await askAi(messages);

    if (!aiResponse || !aiResponse.trim()) {
      throw new AppError("AI failed to generate questions", 503);
    }

    const questionsArray = aiResponse
      .split("\n")
      .map((q) => q.trim().replace(/^\d+[\.\)\-]\s*/, ''))
      .filter((q) => q.length > 0)
      .slice(0, 10);

    if (questionsArray.length === 0) {
      throw new AppError("Could not parse generated questions", 503);
    }

    const interview = await Interview.create({
      userId: user._id,
      role,
      experience,
      mode,
      resumeText: safeResume,
      questions: questionsArray.map((q, index) => {
        let diff = "easy";
        let time = 60;
        if (index >= 3 && index <= 6) { diff = "medium"; time = 90; }
        else if (index > 6) { diff = "hard"; time = 120; }
        return {
          question: q,
          difficulty: diff,
          timeLimit: time,
        };
      }),
    });

    user.credits -= 50;
    await user.save();

    res.json({
      success: true,
      data: {
        interviewId: interview._id,
        creditsLeft: user.credits,
        userName: user.name,
        questions: interview.questions,
      },
    });
  } catch (error) {
    if (error.statusCode) throw error;
    throw new AppError(`Failed to generate questions: ${error.message}`, 503);
  }
});

export const submitAnswer = asyncHandler(async (req, res) => {
  const { interviewId, questionIndex, answer, timeTaken } = req.body;

  const interview = await Interview.findOne({ _id: interviewId, userId: req.userId });
  if (!interview) {
    throw new AppError("Interview not found", 404);
  }

  if (!interview.questions[questionIndex]) {
    throw new AppError("Question not found", 404);
  }

  const question = interview.questions[questionIndex];

  if (!answer || !answer.trim()) {
    question.score = 0;
    question.feedback = "No answer provided. Please try again.";
    question.answer = "";

    await interview.save();

    return res.json({
      success: true,
      data: { feedback: question.feedback },
    });
  }

  if (timeTaken > question.timeLimit) {
    question.score = 0;
    question.feedback = "Time limit exceeded. Answer not evaluated.";
    question.answer = answer;

    await interview.save();

    return res.json({
      success: true,
      data: { feedback: question.feedback },
    });
  }

  const messages = [
    {
      role: "system",
      content: `Evaluate the candidate's answer professionally.
Score in 3 areas (0-10):
1. Confidence - clarity and confidence
2. Communication - language clarity
3. Correctness - accuracy and relevance

Return ONLY valid JSON:
{
  "confidence": number,
  "communication": number,
  "correctness": number,
  "finalScore": number,
  "feedback": "10-15 word feedback"
}`,
    },
    {
      role: "user",
      content: `Question: ${question.question}\nAnswer: ${answer}`,
    },
  ];

  try {
    const aiResponse = await askAi(messages);
    let cleanJson = aiResponse.replace(/```json|```/g, "").trim();
    const jsonMatch = cleanJson.match(/\{[\s\S]*\}/);
    if (jsonMatch) cleanJson = jsonMatch[0];
    const parsed = JSON.parse(cleanJson);

    question.answer = answer;
    question.confidence = parsed.confidence;
    question.communication = parsed.communication;
    question.correctness = parsed.correctness;
    question.score = parsed.finalScore;
    question.feedback = parsed.feedback;

    await interview.save();

    return res.json({
      success: true,
      data: { feedback: parsed.feedback },
    });
  } catch (error) {
    throw new AppError(`Failed to evaluate answer: ${error.message}`, 500);
  }
});

export const finishInterview = asyncHandler(async (req, res) => {
  const { interviewId } = req.body;

  const interview = await Interview.findOne({ _id: interviewId, userId: req.userId });
  if (!interview) {
    throw new AppError("Interview not found", 404);
  }

  const totalQuestions = interview.questions.length;

  let totalScore = 0;
  let totalConfidence = 0;
  let totalCommunication = 0;
  let totalCorrectness = 0;

  interview.questions.forEach((q) => {
    totalScore += q.score || 0;
    totalConfidence += q.confidence || 0;
    totalCommunication += q.communication || 0;
    totalCorrectness += q.correctness || 0;
  });

  const finalScore = totalQuestions ? totalScore / totalQuestions : 0;
  const avgConfidence = totalQuestions ? totalConfidence / totalQuestions : 0;
  const avgCommunication = totalQuestions
    ? totalCommunication / totalQuestions
    : 0;
  const avgCorrectness = totalQuestions ? totalCorrectness / totalQuestions : 0;

  interview.finalScore = finalScore;
  interview.status = "completed";

  await interview.save();

  return res.json({
    success: true,
    data: {
      finalScore: Number(finalScore.toFixed(1)),
      confidence: Number(avgConfidence.toFixed(1)),
      communication: Number(avgCommunication.toFixed(1)),
      correctness: Number(avgCorrectness.toFixed(1)),
      questionWiseScore: interview.questions.map((q) => ({
        question: q.question,
        score: q.score || 0,
        feedback: q.feedback || "",
        confidence: q.confidence || 0,
        communication: q.communication || 0,
        correctness: q.correctness || 0,
      })),
    },
  });
});

export const getMyInterviews = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  const interviews = await Interview.find({ userId: req.userId })
    .sort({ createdAt: -1 })
    .select("role experience mode finalScore status createdAt")
    .limit(limit)
    .skip(skip);

  const total = await Interview.countDocuments({ userId: req.userId });

  res.json({
    success: true,
    data: {
      interviews,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    },
  });
});

export const getInterviewReport = asyncHandler(async (req, res) => {
  const interview = await Interview.findById(req.params.id);

  if (!interview) {
    throw new AppError("Interview not found", 404);
  }

  if (interview.userId.toString() !== req.userId) {
    throw new AppError("Unauthorized to access this interview", 403);
  }

  const totalQuestions = interview.questions.length;

  let totalConfidence = 0;
  let totalCommunication = 0;
  let totalCorrectness = 0;

  interview.questions.forEach((q) => {
    totalConfidence += q.confidence || 0;
    totalCommunication += q.communication || 0;
    totalCorrectness += q.correctness || 0;
  });

  const avgConfidence = totalQuestions ? totalConfidence / totalQuestions : 0;
  const avgCommunication = totalQuestions
    ? totalCommunication / totalQuestions
    : 0;
  const avgCorrectness = totalQuestions ? totalCorrectness / totalQuestions : 0;

  return res.json({
    success: true,
    data: {
      finalScore: interview.finalScore,
      confidence: Number(avgConfidence.toFixed(1)),
      communication: Number(avgCommunication.toFixed(1)),
      correctness: Number(avgCorrectness.toFixed(1)),
      questionWiseScore: interview.questions,
    },
  });
});
