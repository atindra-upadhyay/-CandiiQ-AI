import { GoogleGenAI } from "@google/genai";
import crypto from "crypto";
import { askAi as askOpenRouter } from "./openRouter.service.js";

/**
 * Resolves the configured Gemini model.
 * Defaults to 'gemini-3.5-flash', verified active, fast (~5s), and free-tier eligible.
 */
export const getActiveModel = () => {
  return (
    process.env.GEMINI_MODEL ||
    process.env.GOOGLE_GEMINI_MODEL ||
    "gemini-3.5-flash"
  );
};

// In-flight request de-duplication cache to prevent duplicate calls on double submissions
const inFlightRequests = new Map();

/**
 * Generates a SHA-256 hash representing a request for in-flight deduplication.
 */
const getRequestHash = (messages, options) => {
  const payload = JSON.stringify({ messages, options });
  return crypto.createHash("sha256").update(payload).digest("hex");
};

/**
 * Helper to sleep for exponential backoff with random jitter.
 */
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Parses Gemini error JSON details safely.
 */
const parseGeminiError = (error) => {
  let status = error.status;
  let code = "UNKNOWN";
  let message = error.message || "Unknown error";
  let isDailyQuota = false;
  let retryAfterSeconds = 0;

  if (typeof error.message === "string") {
    try {
      const parsed = JSON.parse(error.message);
      if (parsed?.error) {
        status = parsed.error.code || status;
        code = parsed.error.status || code;
        message = parsed.error.message || message;

        if (Array.isArray(parsed.error.details)) {
          for (const detail of parsed.error.details) {
            // Check for daily quota violation
            if (detail["@type"]?.includes("QuotaFailure")) {
              const violations = detail.violations || [];
              for (const v of violations) {
                if (
                  (v.quotaId && v.quotaId.toLowerCase().includes("perday")) ||
                  (v.description && v.description.toLowerCase().includes("per day"))
                ) {
                  isDailyQuota = true;
                }
              }
            }
            // Check for recommended retryDelay
            if (detail["@type"]?.includes("RetryInfo") && detail.retryDelay) {
              const seconds = parseInt(detail.retryDelay, 10);
              if (!isNaN(seconds)) {
                retryAfterSeconds = seconds;
                if (seconds > 300) {
                  isDailyQuota = true;
                }
              }
            }
          }
        }
      }
    } catch {
      // Message was not JSON
    }
  }

  const msgLower = message.toLowerCase();
  if (msgLower.includes("per day") || msgLower.includes("daily")) {
    isDailyQuota = true;
  }

  return { status, code, message, isDailyQuota, retryAfterSeconds };
};

/**
 * Checks if an error is considered retryable (transient server or rate-limit error, NOT daily quota).
 */
const isRetryableError = (errorInfo) => {
  if (errorInfo.isDailyQuota) {
    return false; // Daily quota exhausted cannot be fixed by immediate retries
  }

  const { status, message } = errorInfo;
  if (status === 429 || status === 503 || status === 504 || status === 500) {
    return true;
  }
  const msg = (message || "").toLowerCase();
  if (
    msg.includes("resource_exhausted") ||
    msg.includes("rate limit") ||
    msg.includes("unavailable") ||
    msg.includes("overloaded") ||
    msg.includes("econnreset") ||
    msg.includes("etimedout") ||
    msg.includes("deadline_exceeded")
  ) {
    return true;
  }
  return false;
};

/**
 * Executes a Gemini content generation call with bounded retries and exponential backoff.
 */
const executeGeminiWithRetry = async (ai, model, contents, systemInstruction, maxTokens, temperature, maxRetries = 3) => {
  let attempt = 0;
  let lastError;

  while (attempt <= maxRetries) {
    let timerId;
    try {
      const config = {};
      if (systemInstruction) {
        config.systemInstruction = systemInstruction;
      }
      if (typeof maxTokens === "number") {
        config.maxOutputTokens = maxTokens;
      }
      if (typeof temperature === "number") {
        config.temperature = temperature;
      }

      // 60s timeout safeguard
      const timeoutPromise = new Promise((_, reject) => {
        timerId = setTimeout(() => reject(new Error("Gemini request timed out after 60 seconds")), 60000);
      });

      const generatePromise = ai.models.generateContent({
        model,
        contents,
        config,
      });

      const response = await Promise.race([generatePromise, timeoutPromise]);
      clearTimeout(timerId);

      const text = response?.text;

      if (!text || !text.trim()) {
        throw new Error("Gemini returned an empty response.");
      }

      return text;
    } catch (error) {
      if (timerId) clearTimeout(timerId);
      lastError = error;

      const errorInfo = parseGeminiError(error);
      const retryable = isRetryableError(errorInfo);

      if (retryable && attempt < maxRetries) {
        attempt++;
        let delay;
        if (errorInfo.retryAfterSeconds > 0 && errorInfo.retryAfterSeconds <= 60) {
          delay = errorInfo.retryAfterSeconds * 1000 + Math.floor(Math.random() * 500);
        } else {
          const baseDelay = errorInfo.status === 429 ? 2500 : 1000;
          delay = Math.pow(2, attempt - 1) * baseDelay + Math.floor(Math.random() * 500);
        }

        console.warn(`[Gemini Retry] Transient error (${errorInfo.status || errorInfo.code}). Attempt ${attempt}/${maxRetries} after ${delay}ms...`);
        await wait(delay);
        continue;
      }

      break;
    }
  }

  throw lastError;
};

/**
 * Sends a chat/generation request to Google Gemini API.
 * Preserves the existing messages format: Array<{ role: string, content: string }>.
 *
 * @param {Array<{role: string, content: string}>} messages
 * @param {Object} [options]
 * @param {string} [options.model]
 * @param {number} [options.max_tokens]
 * @param {number} [options.temperature]
 * @returns {Promise<string>}
 */
export const askGemini = async (messages, options = {}) => {
  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    throw new Error("Messages array is empty or invalid.");
  }

  // De-duplicate identical in-flight requests
  const requestHash = getRequestHash(messages, options);
  if (inFlightRequests.has(requestHash)) {
    console.log("[Gemini] Re-using in-flight promise for identical concurrent request.");
    return inFlightRequests.get(requestHash);
  }

  const promise = (async () => {
    const apiKey = process.env.GEMINI_API_KEY;

    // Fallback gracefully to OpenRouter if GEMINI_API_KEY is not yet set
    if (!apiKey) {
      if (process.env.OPEN_ROUTER_API_KEY) {
        console.warn("[Gemini Notice] GEMINI_API_KEY not found in server .env. Falling back to OpenRouter service.");
        return askOpenRouter(messages, options);
      }
      console.error("[Gemini Config Error] GEMINI_API_KEY is not defined in server environment.");
      throw new Error("AI service configuration error: GEMINI_API_KEY is missing on the server.");
    }

    const model = options.model || getActiveModel();
    const maxTokens = typeof options.max_tokens === "number" ? options.max_tokens : 2048;
    const temperature = typeof options.temperature === "number" ? options.temperature : 0.2;

    // Convert OpenAI/OpenRouter role messages into Gemini format
    let systemInstruction = "";
    const contents = [];

    for (const msg of messages) {
      if (msg.role === "system") {
        systemInstruction = systemInstruction ? `${systemInstruction}\n\n${msg.content}` : msg.content;
      } else if (msg.role === "user") {
        contents.push({
          role: "user",
          parts: [{ text: msg.content }],
        });
      } else if (msg.role === "assistant" || msg.role === "model") {
        contents.push({
          role: "model",
          parts: [{ text: msg.content }],
        });
      }
    }

    // If contents is empty (e.g. system-only message), wrap system prompt as user input
    if (contents.length === 0 && systemInstruction) {
      contents.push({
        role: "user",
        parts: [{ text: systemInstruction }],
      });
      systemInstruction = "";
    }

    const ai = new GoogleGenAI({ apiKey });

    try {
      const text = await executeGeminiWithRetry(
        ai,
        model,
        contents,
        systemInstruction,
        maxTokens,
        temperature,
        3
      );
      return text;
    } catch (error) {
      const errorInfo = parseGeminiError(error);
      // Automatically fall back to OpenRouter when Gemini is unavailable, rate-limited, over quota, or errored
      const fallbackStatuses = [404, 429, 500, 502, 503, 504];
      const isFallbackEligible =
        process.env.OPEN_ROUTER_API_KEY &&
        (errorInfo.isDailyQuota ||
          fallbackStatuses.includes(Number(errorInfo.status)) ||
          errorInfo.code === "RESOURCE_EXHAUSTED" ||
          errorInfo.status === "NETWORK_ERROR" ||
          error.message?.includes("empty response") ||
          error.message?.includes("timed out") ||
          error.message?.includes("quota") ||
          error.message?.includes("rate limit") ||
          error.message?.includes("not found"));

      if (isFallbackEligible) {
        console.warn(
          `[AI Fallback] Gemini unavailable (${errorInfo.status || errorInfo.code || "quota/error"}). Trying OpenRouter.`
        );

        return await askOpenRouter(messages, {
          ...options,
          model:
            process.env.OPENROUTER_MODEL ||
            process.env.OPEN_ROUTER_MODEL,
        });
      }

      // Safe sanitized server logging - never logs full keys or private prompt data
      console.error("[Gemini API Error]", {
        status: errorInfo.status || "NETWORK_ERROR",
        code: errorInfo.code,
        model,
        isDailyQuota: errorInfo.isDailyQuota,
        retryAfter: errorInfo.retryAfterSeconds,
        message: errorInfo.message.substring(0, 200),
      });

      // User-safe error reporting with granular classification
      if (errorInfo.isDailyQuota) {
        const hours = errorInfo.retryAfterSeconds > 0 ? (errorInfo.retryAfterSeconds / 3600).toFixed(1) : "24";
        throw new Error(`Gemini API daily request quota reached for model ${model} (resets in ~${hours}h). Please update GEMINI_MODEL in server .env or try again tomorrow.`);
      }

      if (errorInfo.status === 400 && (errorInfo.code === "API_KEY_INVALID" || errorInfo.message.toLowerCase().includes("api key"))) {
        throw new Error("Gemini API authentication failed: Invalid GEMINI_API_KEY in server environment.");
      }

      if (errorInfo.status === 401 || errorInfo.status === 403) {
        throw new Error("Gemini API permission denied. Please verify your GEMINI_API_KEY credentials and API enablement.");
      }

      if (errorInfo.status === 404) {
        throw new Error(`The configured Gemini model (${model}) was not found or is no longer available. Please set a supported model such as gemini-3.5-flash in GEMINI_MODEL.`);
      }

      if (errorInfo.status === 429 || errorInfo.code === "RESOURCE_EXHAUSTED") {
        throw new Error("Gemini API rate limit reached. Please wait a few seconds and try again.");
      }

      if (errorInfo.status >= 500) {
        throw new Error(`Gemini upstream service error (${errorInfo.status}). Please retry shortly.`);
      }

      if (errorInfo.message.includes("timed out")) {
        throw new Error("Gemini request timed out. Please check network connectivity and retry.");
      }

      const safeSnippet = typeof errorInfo.message === "string" ? errorInfo.message.substring(0, 120) : "Gemini API Error";
      throw new Error(`Gemini API Error: ${safeSnippet}`);
    }
  })();

  inFlightRequests.set(requestHash, promise);
  try {
    return await promise;
  } finally {
    inFlightRequests.delete(requestHash);
  }
};

/**
 * Alias askAi to askGemini for drop-in compatibility across controllers.
 */
export const askAi = askGemini;
