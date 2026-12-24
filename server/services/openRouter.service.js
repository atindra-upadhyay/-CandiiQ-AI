import axios from "axios";

/**
 * Resolves the configured OpenRouter model.
 * Defaults to 'openai/gpt-4o-mini' because legacy 'gpt-3.5-turbo' has been deprecated by OpenAI/OpenRouter.
 */
export const getActiveModel = () => {
  return (
    process.env.OPENROUTER_MODEL ||
    process.env.OPEN_ROUTER_MODEL ||
    "openai/gpt-4o-mini"
  );
};

/**
 * Sends a chat completion request to the OpenRouter API.
 * Sanitizes errors and returns user-safe messages without leaking secrets.
 *
 * @param {Array<{role: string, content: string}>} messages
 * @param {Object} [options]
 * @param {string} [options.model]
 * @param {number} [options.max_tokens]
 * @param {number} [options.temperature]
 * @returns {Promise<string>}
 */
export const askAi = async (messages, options = {}) => {
  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    throw new Error("Messages array is empty or invalid.");
  }

  const apiKey = process.env.OPEN_ROUTER_API_KEY;
  if (!apiKey) {
    console.error("[OpenRouter Config Error] OPEN_ROUTER_API_KEY is not defined in server environment.");
    throw new Error("AI service configuration error: OPEN_ROUTER_API_KEY is missing on the server.");
  }

  const model = options.model || getActiveModel();
  const max_tokens = typeof options.max_tokens === "number" ? options.max_tokens : 2000;
  const temperature = typeof options.temperature === "number" ? options.temperature : 0.2;

  try {
    const response = await axios.post(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        model,
        messages,
        max_tokens,
        temperature,
      },
      {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "HTTP-Referer": process.env.FRONTEND_URL || "http://localhost:5173",
          "X-Title": "CandiiQ AI",
        },
        timeout: 45000,
      },
    );

    const content = response?.data?.choices?.[0]?.message?.content;

    if (!content || !content.trim()) {
      throw new Error("AI returned empty response.");
    }

    return content;
  } catch (error) {
    const status = error.response?.status;
    const errorData = error.response?.data?.error || error.response?.data;
    const providerCode = errorData?.metadata?.provider_error_code || errorData?.code;
    const rawMessage = errorData?.message || error.message;

    // Log sanitized error details on the server (never log keys or full prompts)
    console.error("[OpenRouter Error]", {
      status: status || "NETWORK_ERROR",
      model,
      errorCode: providerCode || "N/A",
      message: rawMessage,
      provider: errorData?.metadata?.provider_name || "N/A",
    });

    // Provide clear, safe, non-leaking error messages for callers and UI
    if (status === 401) {
      throw new Error("OpenRouter authentication failed (401). Please verify the server API key.");
    }
    if (status === 402) {
      throw new Error("OpenRouter credits exhausted or budget limit reached (402). Please add credits to your OpenRouter account.");
    }
    if (status === 404) {
      if (rawMessage?.toLowerCase().includes("deprecated") || providerCode === "model_not_found") {
        throw new Error(`The configured AI model (${model}) is deprecated or not found on OpenRouter. Please update OPENROUTER_MODEL.`);
      }
      throw new Error(`OpenRouter model not found (404): ${model}.`);
    }
    if (status === 429) {
      throw new Error("OpenRouter rate limit reached. Please wait a few seconds and try again.");
    }
    if (status >= 500) {
      throw new Error(`OpenRouter upstream provider error (${status}). Please try again shortly.`);
    }
    if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
      throw new Error("OpenRouter request timed out. Please check network connectivity and try again.");
    }
    if (error.code === "ENOTFOUND" || error.code === "ECONNREFUSED") {
      throw new Error("Unable to connect to OpenRouter API. Please check server network connection.");
    }

    const safeSnippet = typeof rawMessage === "string" ? rawMessage.substring(0, 120) : "OpenRouter API Error";
    throw new Error(`OpenRouter API Error: ${safeSnippet}`);
  }
};
