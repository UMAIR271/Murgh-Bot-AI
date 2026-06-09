export type ChatLanguage = "auto" | "en" | "ur" | "pn"

export const CHAT_LANGUAGES: { code: ChatLanguage; label: string }[] = [
  { code: "auto", label: "Auto Detect" },
  { code: "en", label: "English" },
  { code: "ur", label: "اردو" },
  { code: "pn", label: "پنجابی" },
]

export const QUICK_PROMPTS = [
  { label: "My chicken is not eating", prompt: "My chicken is not eating. What should I do?" },
  { label: "Chicken has white diarrhea", prompt: "My chickens have white diarrhea. What could be the problem?" },
  { label: "Broiler weight is not increasing", prompt: "My broiler weight is not increasing. How can I improve FCR and weight gain?" },
  { label: "Vaccination schedule", prompt: "Please tell me the vaccination schedule for broilers in Pakistan." },
  { label: "Heat stress problem", prompt: "My flock is suffering from heat stress. What should I do?" },
  { label: "Sudden death in flock", prompt: "There is sudden death in my flock. What should I do urgently?" },
]

export function getSpeechRecognitionLang(language: ChatLanguage): string {
  switch (language) {
    case "en":
      return "en-US"
    case "ur":
      return "ur-PK"
    case "pn":
      return "pa-PK"
    default:
      return typeof navigator !== "undefined" && navigator.language
        ? navigator.language
        : "en-US"
  }
}

/** Fallback STT locales when the primary locale is unsupported in the browser. */
export function getSpeechRecognitionFallbacks(language: ChatLanguage): string[] {
  switch (language) {
    case "ur":
      return ["ur-PK", "ur-IN", "hi-IN"]
    case "pn":
      return ["pa-PK", "pa-IN", "hi-IN"]
    case "en":
      return ["en-US", "en-GB", "en-IN"]
    default:
      return ["en-US", "ur-PK", "ur-IN", "pa-PK"]
  }
}

export function getSpeechSynthesisLang(language: ChatLanguage): string {
  switch (language) {
    case "en":
      return "en-US"
    case "ur":
      return "ur-PK"
    case "pn":
      return "pa-PK"
    default:
      return "en-US"
  }
}

export function getLanguageInstruction(language: ChatLanguage): string {
  switch (language) {
    case "en":
      return "Reply in English only."
    case "ur":
      return "Reply in Urdu (اردو script) only."
    case "pn":
      return "Reply in Punjabi (پنجابی / Shahmukhi script) only."
    default:
      return "Match the user's language (English, Urdu, Punjabi, Roman Urdu, or Roman Punjabi) unless they clearly switch language."
  }
}

export type TtsVoiceConfig = {
  voice: SpeechSynthesisVoice | null
  lang: string
  /** True when using Hindi voice as fallback for Urdu/Punjabi script */
  usedHindiFallback: boolean
  /** True when no suitable voice exists — browser may garble the text */
  unavailable: boolean
}

function findVoice(voices: SpeechSynthesisVoice[], codes: string[]) {
  for (const code of codes) {
    const match = voices.find((v) => v.lang.toLowerCase().startsWith(code.toLowerCase()))
    if (match) return match
  }
  return null
}

/** Pick a TTS voice that can actually read the target language (never English for Urdu). */
export function resolveTtsVoice(language: ChatLanguage): TtsVoiceConfig {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return { voice: null, lang: "en-US", usedHindiFallback: false, unavailable: true }
  }

  const voices = window.speechSynthesis.getVoices()

  if (language === "en") {
    const voice =
      findVoice(voices, ["en-US", "en-GB", "en-IN", "en"]) ??
      voices.find((v) => v.lang.startsWith("en")) ??
      null
    return {
      voice,
      lang: voice?.lang || "en-US",
      usedHindiFallback: false,
      unavailable: !voice,
    }
  }

  if (language === "ur") {
    const urVoice = findVoice(voices, ["ur-PK", "ur-IN", "ur"])
    if (urVoice) {
      return { voice: urVoice, lang: urVoice.lang, usedHindiFallback: false, unavailable: false }
    }
    // Hindi voice reads Urdu (Arabic script) much better than English on macOS/Chrome.
    const hiVoice = findVoice(voices, ["hi-IN", "hi"])
    if (hiVoice) {
      return { voice: hiVoice, lang: hiVoice.lang, usedHindiFallback: true, unavailable: false }
    }
    return { voice: null, lang: "ur-PK", usedHindiFallback: false, unavailable: true }
  }

  if (language === "pn") {
    const paVoice = findVoice(voices, ["pa-PK", "pa-IN", "pa"])
    if (paVoice) {
      return { voice: paVoice, lang: paVoice.lang, usedHindiFallback: false, unavailable: false }
    }
    const hiVoice = findVoice(voices, ["hi-IN", "hi"])
    if (hiVoice) {
      return { voice: hiVoice, lang: hiVoice.lang, usedHindiFallback: true, unavailable: false }
    }
    return { voice: null, lang: "pa-PK", usedHindiFallback: false, unavailable: true }
  }

  // auto — try Urdu/Hindi first if text might be RTL, else English
  const voice =
    findVoice(voices, ["ur-PK", "hi-IN", "en-US", "en"]) ?? voices[0] ?? null
  return {
    voice,
    lang: voice?.lang || "en-US",
    usedHindiFallback: false,
    unavailable: !voice,
  }
}

export function pickVoiceForLanguage(language: ChatLanguage): SpeechSynthesisVoice | null {
  return resolveTtsVoice(language).voice
}

/** Split long replies into sentence chunks for reliable browser TTS. */
export function splitTextForTts(text: string): string[] {
  const chunks = text
    .split(/(?<=[.!?۔\n])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0)

  if (chunks.length === 0) return [text.trim()].filter(Boolean)

  // Merge very short fragments (e.g. bullet labels)
  const merged: string[] = []
  for (const chunk of chunks) {
    if (merged.length > 0 && chunk.length < 20) {
      merged[merged.length - 1] += ` ${chunk}`
    } else {
      merged.push(chunk)
    }
  }
  return merged
}

let currentAudio: HTMLAudioElement | null = null
let speechAborted = false

/** Stop browser TTS and any server-generated audio playback. */
export function stopAllSpeech() {
  speechAborted = true
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel()
  }
  if (currentAudio) {
    currentAudio.pause()
    currentAudio.src = ""
    currentAudio = null
  }
}

function shouldUseServerTts(language: ChatLanguage, text: string): boolean {
  if (language === "ur" || language === "pn") return true
  if (language === "auto") {
    return /[\u0600-\u06FF\u0750-\u077F\u0A00-\u0A7F]/.test(text)
  }
  return false
}

function playAudioBlob(blob: Blob): Promise<void> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob)
    const audio = new Audio(url)
    currentAudio = audio

    audio.onended = () => {
      URL.revokeObjectURL(url)
      if (currentAudio === audio) currentAudio = null
      resolve()
    }
    audio.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error("Audio playback failed"))
    }
    audio.play().catch(reject)
  })
}

async function speakViaServer(
  text: string,
  language: ChatLanguage,
  onStart?: () => void,
  onEnd?: () => void,
): Promise<{ ok: boolean; warning?: string }> {
  speechAborted = false

  try {
    const res = await fetch("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, language }),
    })

    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      return {
        ok: false,
        warning: err.message || "Could not generate Urdu/Punjabi speech. Read the reply on screen.",
      }
    }

    const { audioChunks } = (await res.json()) as { audioChunks: string[] }
    if (!audioChunks?.length) {
      return { ok: false, warning: "No audio generated." }
    }

    onStart?.()

    for (const b64 of audioChunks) {
      if (speechAborted) break
      const binary = atob(b64)
      const bytes = new Uint8Array(binary.length)
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
      await playAudioBlob(new Blob([bytes], { type: "audio/mpeg" }))
    }

    if (!speechAborted) onEnd?.()
    return { ok: true }
  } catch {
    return {
      ok: false,
      warning: "Speech playback failed. Please read the reply on screen.",
    }
  }
}

async function speakViaBrowser(
  text: string,
  language: ChatLanguage,
  onStart?: () => void,
  onEnd?: () => void,
): Promise<{ ok: boolean; warning?: string }> {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return { ok: false, warning: "Speech not supported" }
  }

  speechAborted = false
  await waitForVoices()
  window.speechSynthesis.cancel()

  const ttsConfig = resolveTtsVoice(language)
  if (ttsConfig.unavailable) {
    return { ok: false, warning: "Voice not available on this device." }
  }

  const chunks = splitTextForTts(text)
  let started = false

  for (const chunk of chunks) {
    if (speechAborted) break
    await new Promise<void>((resolve, reject) => {
      const utterance = new SpeechSynthesisUtterance(chunk)
      utterance.lang = ttsConfig.lang
      utterance.rate = language === "ur" || language === "pn" ? 0.88 : 1
      if (ttsConfig.voice) utterance.voice = ttsConfig.voice

      utterance.onstart = () => {
        if (!started) {
          started = true
          onStart?.()
        }
      }
      utterance.onend = () => resolve()
      utterance.onerror = (e) => {
        if (e.error === "canceled" || e.error === "interrupted") resolve()
        else reject(new Error(e.error))
      }

      window.speechSynthesis.speak(utterance)
    })
  }

  if (!speechAborted) onEnd?.()
  return {
    ok: true,
    warning: ttsConfig.usedHindiFallback
      ? "Using Hindi voice (closest available on this device)."
      : undefined,
  }
}

/** Speak text aloud — Urdu/Punjabi use server TTS (works on all devices). */
export async function speakText(
  text: string,
  language: ChatLanguage,
  onStart?: () => void,
  onEnd?: () => void,
): Promise<{ ok: boolean; warning?: string }> {
  if (!text.trim()) return { ok: false, warning: "Nothing to speak" }

  stopAllSpeech()

  if (shouldUseServerTts(language, text)) {
    return speakViaServer(text, language, onStart, onEnd)
  }

  return speakViaBrowser(text, language, onStart, onEnd)
}

/** Wait until browser TTS voices are loaded (Chrome loads them asynchronously). */
export function waitForVoices(timeoutMs = 2500): Promise<SpeechSynthesisVoice[]> {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return Promise.resolve([])
  }

  const existing = window.speechSynthesis.getVoices()
  if (existing.length > 0) return Promise.resolve(existing)

  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      window.speechSynthesis.removeEventListener("voiceschanged", onVoices)
      resolve(window.speechSynthesis.getVoices())
    }, timeoutMs)

    const onVoices = () => {
      const voices = window.speechSynthesis.getVoices()
      if (voices.length > 0) {
        clearTimeout(timer)
        window.speechSynthesis.removeEventListener("voiceschanged", onVoices)
        resolve(voices)
      }
    }

    window.speechSynthesis.addEventListener("voiceschanged", onVoices)
    window.speechSynthesis.getVoices()
  })
}

/** Guess TTS language from reply text when Auto Detect is selected. */
export function detectSpeechLanguageFromText(
  text: string,
  fallback: ChatLanguage = "en",
): ChatLanguage {
  if (/[\u0600-\u06FF\u0750-\u077F]/.test(text)) {
    if (/[\u0A00-\u0A7F]/.test(text)) return "pn"
    return "ur"
  }
  if (/[\u0A00-\u0A7F]/.test(text)) return "pn"
  return fallback === "auto" ? "en" : fallback
}

export function getTtsLanguage(selected: ChatLanguage, replyText: string): ChatLanguage {
  if (selected === "auto") return detectSpeechLanguageFromText(replyText, "en")
  return selected
}

export function isSafariBrowser(): boolean {
  if (typeof navigator === "undefined") return false
  const ua = navigator.userAgent
  return /Safari/i.test(ua) && !/Chrome|Chromium|CriOS|FxiOS|EdgiOS/i.test(ua)
}

/** Safari mic may work but Web Speech Recognition does not — use server STT instead. */
export function shouldUseServerStt(): boolean {
  return isSafariBrowser()
}

function pickRecordingMimeType(): string | undefined {
  if (typeof MediaRecorder === "undefined") return undefined
  for (const type of ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/aac"]) {
    if (MediaRecorder.isTypeSupported(type)) return type
  }
  return undefined
}

/** Record microphone audio for server-side transcription (Safari). */
export class AudioCapture {
  private stream: MediaStream | null = null
  private recorder: MediaRecorder | null = null
  private chunks: Blob[] = []

  get isActive() {
    return this.recorder?.state === "recording"
  }

  async start(): Promise<void> {
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    const mimeType = pickRecordingMimeType()
    this.recorder = mimeType
      ? new MediaRecorder(this.stream, { mimeType })
      : new MediaRecorder(this.stream)
    this.chunks = []
    this.recorder.ondataavailable = (event) => {
      if (event.data.size > 0) this.chunks.push(event.data)
    }
    this.recorder.start(400)
  }

  async stop(): Promise<Blob> {
    const recorder = this.recorder
    if (!recorder || recorder.state === "inactive") {
      const type = this.chunks[0]?.type || "audio/webm"
      const blob = new Blob(this.chunks, { type })
      this.cleanup()
      return blob
    }

    return new Promise((resolve, reject) => {
      recorder.onstop = () => {
        const type = recorder.mimeType || this.chunks[0]?.type || "audio/webm"
        const blob = new Blob(this.chunks, { type })
        this.cleanup()
        resolve(blob)
      }
      recorder.onerror = () => {
        this.cleanup()
        reject(new Error("Recording failed"))
      }
      recorder.stop()
    })
  }

  cancel() {
    try {
      if (this.recorder?.state === "recording") this.recorder.stop()
    } catch {
      /* ignore */
    }
    this.cleanup()
    this.chunks = []
  }

  private cleanup() {
    this.stream?.getTracks().forEach((track) => track.stop())
    this.stream = null
    this.recorder = null
  }
}

export async function transcribeAudioBlob(
  blob: Blob,
  language: ChatLanguage,
): Promise<{ text: string; error?: string }> {
  if (!blob.size) {
    return { text: "", error: "No audio recorded. Please speak louder and try again." }
  }

  const formData = new FormData()
  const ext = blob.type.includes("mp4") ? "m4a" : blob.type.includes("aac") ? "aac" : "webm"
  formData.append("file", blob, `recording.${ext}`)
  const lang = language === "pn" ? "pa" : language === "auto" ? "" : language
  if (lang) formData.append("language", lang)

  const res = await fetch("/api/stt", { method: "POST", body: formData })
  const data = (await res.json().catch(() => ({}))) as { text?: string; message?: string; error?: string }

  if (!res.ok) {
    return {
      text: "",
      error: data.message || data.error || "Could not transcribe audio. Please type your message.",
    }
  }

  const text = String(data.text || "").trim()
  if (!text) {
    return { text: "", error: "No speech detected. Please try again or type your message." }
  }

  return { text }
}

export function isVoiceInputSupported(): boolean {
  if (typeof window === "undefined") return false
  if (shouldUseServerStt()) {
    return Boolean(navigator.mediaDevices && typeof MediaRecorder !== "undefined")
  }
  return Boolean(getSpeechRecognitionConstructor())
}

/** Safari requires mic permission from a user tap — call this before speech recognition. */
export async function requestMicrophoneAccess(): Promise<{
  granted: boolean
  error?: "denied" | "unavailable" | "unsupported"
}> {
  if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
    return { granted: false, error: "unsupported" }
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    stream.getTracks().forEach((track) => track.stop())
    return { granted: true }
  } catch (err) {
    const name = err instanceof DOMException ? err.name : ""
    if (name === "NotAllowedError" || name === "PermissionDeniedError") {
      return { granted: false, error: "denied" }
    }
    return { granted: false, error: "unavailable" }
  }
}

export function getMicrophoneBlockedMessage(): string {
  if (isSafariBrowser()) {
    return "Microphone access denied. In Safari: tap AA in the address bar → Website Settings → Microphone → Allow, then tap Enable Microphone again."
  }
  return "Microphone is blocked. Please allow microphone permission in your browser settings."
}

export function getSafariVoiceHint(): string {
  return "Safari: tap Enable Microphone, speak, then tap the red button when finished."
}

export type SpeechRecognitionCtor = new () => SpeechRecognition

export function getSpeechRecognitionConstructor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null
  const w = window as Window & {
    SpeechRecognition?: SpeechRecognitionCtor
    webkitSpeechRecognition?: SpeechRecognitionCtor
  }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}
