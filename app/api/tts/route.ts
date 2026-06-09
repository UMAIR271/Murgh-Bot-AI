import { type NextRequest } from "next/server"

export const maxDuration = 30

const MAX_CHARS = 180

function toGoogleLang(language: string): string {
  if (language === "ur") return "ur"
  if (language === "pn") return "pa"
  if (language === "en") return "en"
  return "ur"
}

function chunkText(text: string): string[] {
  const trimmed = text.trim()
  if (!trimmed) return []
  if (trimmed.length <= MAX_CHARS) return [trimmed]

  const parts = trimmed
    .split(/(?<=[.!?۔\n])\s+/)
    .map((s) => s.trim())
    .filter(Boolean)

  const chunks: string[] = []
  let current = ""

  for (const part of parts) {
    if (part.length > MAX_CHARS) {
      if (current) {
        chunks.push(current)
        current = ""
      }
      for (let i = 0; i < part.length; i += MAX_CHARS) {
        chunks.push(part.slice(i, i + MAX_CHARS))
      }
      continue
    }

    if ((current + " " + part).trim().length > MAX_CHARS) {
      if (current) chunks.push(current)
      current = part
    } else {
      current = current ? `${current} ${part}` : part
    }
  }

  if (current) chunks.push(current)
  return chunks
}

async function fetchGoogleTts(text: string, tl: string): Promise<ArrayBuffer> {
  const url = `https://translate.googleapis.com/translate_tts?ie=UTF-8&client=gtx&tl=${tl}&q=${encodeURIComponent(text)}`

  const res = await fetch(url, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    },
  })

  if (!res.ok) {
    throw new Error(`TTS fetch failed (${res.status})`)
  }

  return res.arrayBuffer()
}

export async function POST(req: NextRequest) {
  try {
    const { text, language = "ur" } = await req.json()

    if (!text || !String(text).trim()) {
      return Response.json({ error: "No text provided" }, { status: 400 })
    }

    const tl = toGoogleLang(language)
    const chunks = chunkText(String(text))

    if (chunks.length === 0) {
      return Response.json({ error: "Empty text" }, { status: 400 })
    }

    const audioChunks: string[] = []

    for (const chunk of chunks) {
      const buffer = await fetchGoogleTts(chunk, tl)
      audioChunks.push(Buffer.from(buffer).toString("base64"))
    }

    return Response.json({ audioChunks, language: tl })
  } catch (error) {
    console.error("TTS API error:", error)
    return Response.json(
      { error: "Failed to generate speech", message: "Could not read text aloud." },
      { status: 500 },
    )
  }
}
