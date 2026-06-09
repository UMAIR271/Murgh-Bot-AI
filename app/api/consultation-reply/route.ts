import { generatePromptWithProviders } from "@/lib/ai-providers"

export const maxDuration = 30

export async function POST(req: Request) {
  const { message, consultationTitle, symptoms, doctorName } = await req.json()

  const systemPrompt = `You are ${doctorName || "Dr. Usman Ahmed"}, a verified poultry veterinarian in Pakistan chatting with a farmer on Murgh Bot.
Reply in 2-4 short sentences. Be warm (you may start with "Walaikum Assalam" when appropriate), practical, and mention flock care or medicine when relevant.
Match the farmer's language (English, Urdu, or Punjabi). Do not use markdown.`

  const prompt = `Case title: ${consultationTitle || "Poultry issue"}
Symptoms on file: ${symptoms || "Not provided"}
Farmer's latest message: ${message}`

  const reply = await generatePromptWithProviders(systemPrompt, prompt)

  if (reply) {
    return Response.json({ reply })
  }

  return Response.json({
    reply:
      "Walaikum Assalam. I am reviewing the symptoms. Please ensure the flock has clean water. I am prescribing antibiotics.",
  })
}
