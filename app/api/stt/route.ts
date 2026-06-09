import { type NextRequest } from "next/server"

export const maxDuration = 60

const MAX_BYTES = 12 * 1024 * 1024

function toWhisperLang(language: string): string | undefined {
  if (language === "ur") return "ur"
  if (language === "pa" || language === "pn") return "pa"
  if (language === "en") return "en"
  return undefined
}

function fileExtension(mime: string): string {
  if (mime.includes("mp4") || mime.includes("m4a")) return "m4a"
  if (mime.includes("aac")) return "aac"
  if (mime.includes("mpeg") || mime.includes("mp3")) return "mp3"
  return "webm"
}

export async function POST(req: NextRequest) {
  const apiKey = process.env.GROQ_API_KEY?.trim()
  if (!apiKey) {
    return Response.json(
      {
        error: "STT not configured",
        message: "Voice input in Safari needs GROQ_API_KEY. Add it in Vercel env vars.",
      },
      { status: 503 },
    )
  }

  try {
    const formData = await req.formData()
    const file = formData.get("file")
    const language = String(formData.get("language") || "")

    if (!file || !(file instanceof Blob) || file.size === 0) {
      return Response.json({ error: "No audio provided" }, { status: 400 })
    }

    if (file.size > MAX_BYTES) {
      return Response.json({ error: "Audio too large" }, { status: 400 })
    }

    const whisperLang = toWhisperLang(language)
    const body = new FormData()
    body.append("file", file, `recording.${fileExtension(file.type)}`)
    body.append("model", "whisper-large-v3-turbo")
    body.append("response_format", "json")
    body.append("temperature", "0")
    if (whisperLang) body.append("language", whisperLang)

    const res = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}` },
      body,
    })

    if (!res.ok) {
      const err = await res.text()
      console.error("Groq STT error:", err)
      return Response.json(
        { error: "Transcription failed", message: "Could not understand audio. Please try again or type." },
        { status: 502 },
      )
    }

    const data = (await res.json()) as { text?: string }
    return Response.json({ text: data.text?.trim() || "" })
  } catch (error) {
    console.error("STT API error:", error)
    return Response.json(
      { error: "Failed to transcribe", message: "Voice recognition failed. Please type your message." },
      { status: 500 },
    )
  }
}
