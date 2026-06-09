import { getLanguageInstruction, type ChatLanguage } from "@/lib/voice-chat"
import { generateWithProviders, type ChatMessage } from "@/lib/ai-providers"

export const maxDuration = 60

const BASE_SYSTEM_PROMPT = `You are Murgh Bot AI, a helpful poultry assistant for farmers. You can reply in English, Urdu, Punjabi, Roman Urdu, and Roman Punjabi. Help with poultry disease symptoms, broiler farming, layer farming, feed, water, vaccination, mortality, shed management, heat stress, cold stress, FCR, weight gain, egg production, and farm guidance.

You are not a replacement for a real poultry doctor. Never give a guaranteed final diagnosis.

For high mortality, breathing problems, bloody diarrhea, paralysis, sudden death, or fast-spreading disease, tell the user to contact a poultry veterinarian urgently.

Be practical, empathetic, and concise. Use local Pakistani farming context when helpful.`

export async function POST(req: Request) {
  const hasGemini = Boolean(process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim())
  const hasGroq = Boolean(process.env.GROQ_API_KEY?.trim())

  if (!hasGemini && !hasGroq) {
    return Response.json(
      {
        error: "No AI provider configured",
        message:
          "Chat is not configured. Add GOOGLE_GENERATIVE_AI_API_KEY or GROQ_API_KEY to your .env file.",
      },
      { status: 503 },
    )
  }

  const { messages, language = "auto" } = await req.json()

  const rawMessages = Array.isArray(messages) ? messages : []

  const cleanMessages = rawMessages
    .filter(
      (m: { role?: string; content?: string }) =>
        m?.content && String(m.content).trim().length > 0,
    )
    .map((m: { role: string; content: string }) => ({
      role: (m.role === "assistant" ? "assistant" : "user") as "user" | "assistant",
      content: String(m.content).trim(),
    }))

  const normalizedMessages: ChatMessage[] = []
  for (const msg of cleanMessages) {
    const last = normalizedMessages[normalizedMessages.length - 1]
    if (last && last.role === msg.role) {
      last.content = `${last.content}\n${msg.content}`
    } else {
      normalizedMessages.push({ role: msg.role, content: msg.content })
    }
  }

  if (normalizedMessages.length === 0) {
    return Response.json(
      {
        error: "No messages provided",
        message: "No messages to send. Please type or speak your question again.",
      },
      { status: 400 },
    )
  }

  const langInstruction = getLanguageInstruction((language as ChatLanguage) || "auto")
  const systemPrompt = `${BASE_SYSTEM_PROMPT}\n\n${langInstruction}\n\nAlways provide a helpful, non-empty reply in the selected language. Never return a blank response.`

  const result = await generateWithProviders(systemPrompt, normalizedMessages)

  if ("text" in result) {
    return new Response(result.text, {
      status: 200,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    })
  }

  if (result.error === "rate_limit") {
    return Response.json(
      {
        error: "rate_limited",
        message:
          "AI is busy right now (rate limit reached). Please wait a few seconds and try again.",
      },
      { status: 429 },
    )
  }

  return Response.json(
    {
      error: "Failed to generate response",
      message: "I could not generate a reply. Please try again in a moment.",
    },
    { status: 500 },
  )
}
