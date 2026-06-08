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

export function pickVoiceForLanguage(language: ChatLanguage): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null

  const voices = window.speechSynthesis.getVoices()
  if (!voices.length) return null

  const prefs =
    language === "ur"
      ? ["ur-PK", "ur"]
      : language === "pn"
        ? ["pa-PK", "pa-IN", "pa"]
        : language === "en"
          ? ["en-US", "en-GB", "en"]
          : ["ur-PK", "ur", "pa-PK", "pa-IN", "en-US", "en"]

  for (const code of prefs) {
    const match = voices.find((v) => v.lang.toLowerCase().startsWith(code.toLowerCase()))
    if (match) return match
  }

  return voices[0] ?? null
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
