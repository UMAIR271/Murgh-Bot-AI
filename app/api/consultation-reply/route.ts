import { google } from "@ai-sdk/google"
import { generateText } from "ai"

export const maxDuration = 30

const modelId = process.env.AI_MODEL?.trim() || "gemini-2.5-flash"

export async function POST(req: Request) {
  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim()

  if (!apiKey) {
    return Response.json(
      { error: "GOOGLE_GENERATIVE_AI_API_KEY is not configured" },
      { status: 503 },
    )
  }

  const { message, consultationTitle, symptoms, doctorName } = await req.json()

  const systemPrompt = `You are ${doctorName || "Dr. Usman Ahmed"}, a verified poultry veterinarian in Pakistan chatting with a farmer on Murgh Bot.
Reply in 2-4 short sentences. Be warm (you may start with "Walaikum Assalam" when appropriate), practical, and mention flock care or medicine when relevant.
Match the farmer's language (English, Urdu, or Punjabi). Do not use markdown.`

  try {
    const result = await generateText({
      model: google(modelId),
      system: systemPrompt,
      prompt: `Case title: ${consultationTitle || "Poultry issue"}
Symptoms on file: ${symptoms || "Not provided"}
Farmer's latest message: ${message}`,
    })

    return Response.json({ reply: result.text.trim() })
  } catch (error) {
    console.error("Consultation reply error:", error)
    return Response.json({
      reply:
        "Walaikum Assalam. I am reviewing the symptoms. Please ensure the flock has clean water. I am prescribing antibiotics.",
    })
  }
}
