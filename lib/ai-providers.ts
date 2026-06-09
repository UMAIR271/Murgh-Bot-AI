import { google } from "@ai-sdk/google"
import { groq } from "@ai-sdk/groq"
import { generateText } from "ai"

export type ChatMessage = { role: "user" | "assistant"; content: string }

const GEMINI_MODELS = [
  process.env.AI_MODEL?.trim() || "gemini-2.5-flash-lite",
  "gemini-2.5-flash-lite",
  "gemini-2.5-flash",
].filter((m, i, arr) => arr.indexOf(m) === i)

const GROQ_MODELS = ["llama-3.3-70b-versatile", "llama-3.1-8b-instant"]

function isRateLimitError(error: unknown): boolean {
  const e = error as { statusCode?: number; status?: number; message?: string; isRetryable?: boolean }
  if (!e) return false
  if (e.statusCode === 429 || e.status === 429) return true
  if (e.isRetryable) return true
  const msg = (e.message || "").toLowerCase()
  return (
    msg.includes("rate") ||
    msg.includes("quota") ||
    msg.includes("resource_exhausted") ||
    msg.includes("limit")
  )
}

export async function generateWithProviders(
  systemPrompt: string,
  messages: ChatMessage[],
): Promise<{ text: string; provider: string } | { error: "rate_limit" | "failed"; detail: string }> {
  const hasGemini = Boolean(process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim())
  const hasGroq = Boolean(process.env.GROQ_API_KEY?.trim())

  let lastWasRateLimit = false
  let lastDetail = ""

  if (hasGemini) {
    for (const modelId of GEMINI_MODELS) {
      try {
        const { text } = await generateText({
          model: google(modelId),
          system: systemPrompt,
          messages,
        })
        if (text?.trim()) return { text: text.trim(), provider: `gemini:${modelId}` }
        lastDetail = `Gemini ${modelId} returned empty text`
      } catch (error) {
        lastDetail = error instanceof Error ? error.message : String(error)
        lastWasRateLimit = isRateLimitError(error)
        console.error(`Gemini "${modelId}" failed:`, lastDetail)
      }
    }
  }

  if (hasGroq) {
    for (const modelId of GROQ_MODELS) {
      try {
        const { text } = await generateText({
          model: groq(modelId),
          system: systemPrompt,
          messages,
        })
        if (text?.trim()) return { text: text.trim(), provider: `groq:${modelId}` }
        lastDetail = `Groq ${modelId} returned empty text`
      } catch (error) {
        lastDetail = error instanceof Error ? error.message : String(error)
        lastWasRateLimit = isRateLimitError(error)
        console.error(`Groq "${modelId}" failed:`, lastDetail)
      }
    }
  }

  if (!hasGemini && !hasGroq) {
    return {
      error: "failed",
      detail: "No AI provider configured. Add GOOGLE_GENERATIVE_AI_API_KEY or GROQ_API_KEY.",
    }
  }

  return {
    error: lastWasRateLimit ? "rate_limit" : "failed",
    detail: lastDetail,
  }
}

export async function generatePromptWithProviders(
  systemPrompt: string,
  prompt: string,
): Promise<string | null> {
  const result = await generateWithProviders(systemPrompt, [{ role: "user", content: prompt }])
  return "text" in result ? result.text : null
}
