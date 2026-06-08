import { google } from "@ai-sdk/google"
import { streamText } from "ai"
import { getLanguageInstruction, type ChatLanguage } from "@/lib/voice-chat"

export const maxDuration = 60

const modelId = "gemini-2.5-flash"

const BASE_SYSTEM_PROMPT = `You are Murgh Bot AI, a helpful poultry assistant for farmers. You can reply in English, Urdu, Punjabi, Roman Urdu, and Roman Punjabi. Help with poultry disease symptoms, broiler farming, layer farming, feed, water, vaccination, mortality, shed management, heat stress, cold stress, FCR, weight gain, egg production, and farm guidance.

You are not a replacement for a real poultry doctor. Never give a guaranteed final diagnosis.

For high mortality, breathing problems, bloody diarrhea, paralysis, sudden death, or fast-spreading disease, tell the user to contact a poultry veterinarian urgently.

Be practical, empathetic, and concise. Use local Pakistani farming context when helpful.`

export async function POST(req: Request) {
  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim()

  if (!apiKey) {
    return Response.json(
      {
        error: "GOOGLE_GENERATIVE_AI_API_KEY is not configured",
        message:
          "Chat is not configured. Add GOOGLE_GENERATIVE_AI_API_KEY to your .env file and restart the dev server.",
      },
      { status: 503 },
    )
  }

  const { messages, language = "auto" } = await req.json()

  const langInstruction = getLanguageInstruction((language as ChatLanguage) || "auto")
  const systemPrompt = `${BASE_SYSTEM_PROMPT}\n\n${langInstruction}`

  try {
    const result = streamText({
      model: google(modelId),
      system: systemPrompt,
      messages: messages.map((m: { role: string; content: string }) => ({
        role: m.role as "user" | "assistant",
        content: m.content,
      })),
    })

    return result.toTextStreamResponse()
  } catch (error) {
    console.error("Chat API error:", error)
    return Response.json(
      { error: "Failed to generate response", message: "I apologize, but I encountered an error. Please try again." },
      { status: 500 },
    )
  }
}
