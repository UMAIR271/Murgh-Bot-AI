"use client"

import { useState, useEffect, useRef, useCallback, FormEvent } from "react"
import { ArrowLeft, Send, Mic, Square, Volume2, VolumeX, Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"
import {
  CHAT_LANGUAGES,
  QUICK_PROMPTS,
  getSpeechRecognitionLang,
  getSpeechSynthesisLang,
  getSpeechRecognitionConstructor,
  pickVoiceForLanguage,
  type ChatLanguage,
} from "@/lib/voice-chat"

interface ChatPageProps {
  onBack: () => void
  user?: { id: string; full_name?: string } | null
  initialMessage?: string
  initialLanguage?: string
}

interface Message {
  id: string
  role: "user" | "assistant"
  content: string
}

const VOICE_NOTE =
  "Voice support depends on your browser. Urdu and Punjabi voice may work better on Chrome. You can always type Roman Urdu or Punjabi."

export function ChatPage({
  onBack,
  initialMessage,
  initialLanguage = "auto",
}: ChatPageProps) {
  const [selectedLanguage, setSelectedLanguage] = useState<ChatLanguage>(
    (initialLanguage === "en" || initialLanguage === "ur" || initialLanguage === "pn"
      ? initialLanguage
      : "auto") as ChatLanguage,
  )
  const [isListening, setIsListening] = useState(false)
  const [voiceError, setVoiceError] = useState<string | null>(null)
  const [punjabiVoiceWarning, setPunjabiVoiceWarning] = useState(false)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null)
  const [input, setInput] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        "Assalam o Alaikum! I am Murgh Bot AI. Tell me your poultry problem in English, Urdu, Punjabi, or Roman Urdu/Punjabi. You can type or use the microphone.\n\nعلامات یا مسئلہ بتائیں۔ آپ بول سکتے ہیں یا لکھ سکتے ہیں۔",
    },
  ])

  const recognitionRef = useRef<SpeechRecognition | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const initialMessageSent = useRef(false)
  const pendingTranscriptRef = useRef("")

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages, isLoading])

  useEffect(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.getVoices()
    }
  }, [])

  const stopSpeaking = useCallback(() => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel()
    }
    setIsSpeaking(false)
    setSpeakingMessageId(null)
  }, [])

  const speakMessage = useCallback(
    (text: string, messageId: string) => {
      if (!("speechSynthesis" in window)) return

      stopSpeaking()

      const utterance = new SpeechSynthesisUtterance(text)
      const lang = getSpeechSynthesisLang(selectedLanguage)
      utterance.lang = lang

      let voice = pickVoiceForLanguage(selectedLanguage)
      if (selectedLanguage === "pn" && !voice) {
        voice = pickVoiceForLanguage("pn")
        if (!voice) {
          utterance.lang = "pa-IN"
        }
      }
      if (voice) utterance.voice = voice

      utterance.onstart = () => {
        setIsSpeaking(true)
        setSpeakingMessageId(messageId)
      }
      utterance.onend = () => {
        setIsSpeaking(false)
        setSpeakingMessageId(null)
      }
      utterance.onerror = () => {
        setIsSpeaking(false)
        setSpeakingMessageId(null)
      }

      window.speechSynthesis.speak(utterance)
    },
    [selectedLanguage, stopSpeaking],
  )

  const sendMessage = useCallback(
    async (content: string, autoSpeakReply = true) => {
      const trimmed = content.trim()
      if (!trimmed || isLoading) return

      const userMessage: Message = {
        id: `user-${Date.now()}`,
        role: "user",
        content: trimmed,
      }

      const assistantId = `assistant-${Date.now()}`

      let historyForApi: { role: string; content: string }[] = []

      setMessages((prev) => {
        historyForApi = [...prev, userMessage].map((m) => ({
          role: m.role,
          content: m.content,
        }))
        return [
          ...prev,
          userMessage,
          { id: assistantId, role: "assistant", content: "" },
        ]
      })

      setInput("")
      setIsLoading(true)

      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: historyForApi,
            language: selectedLanguage,
          }),
        })

        if (response.status === 503) {
          const err = await response.json()
          throw new Error(err.message || "GOOGLE_GENERATIVE_AI_API_KEY is missing")
        }

        if (!response.ok) {
          const err = await response.json().catch(() => ({}))
          throw new Error(err.message || "Failed to get response")
        }

        const reader = response.body?.getReader()
        if (!reader) {
          const text = await response.text()
          setMessages((prev) =>
            prev.map((m) => (m.id === assistantId ? { ...m, content: text } : m)),
          )
          if (autoSpeakReply && text) speakMessage(text, assistantId)
          return
        }

        const decoder = new TextDecoder()
        let fullText = ""

        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          fullText += decoder.decode(value, { stream: true })
          setMessages((prev) =>
            prev.map((m) => (m.id === assistantId ? { ...m, content: fullText } : m)),
          )
        }

        if (autoSpeakReply && fullText.trim()) {
          speakMessage(fullText, assistantId)
        }
      } catch (error) {
        console.error("Chat error:", error)
        const errText =
          error instanceof Error
            ? error.message
            : "I apologize, but I encountered an error. Please try again or consult a poultry veterinarian."

        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId ? { ...m, content: errText } : m,
          ),
        )
      } finally {
        setIsLoading(false)
      }
    },
    [isLoading, selectedLanguage, speakMessage],
  )

  useEffect(() => {
    if (initialMessage && !initialMessageSent.current) {
      initialMessageSent.current = true
      sendMessage(initialMessage)
    }
  }, [initialMessage, sendMessage])

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop()
    recognitionRef.current = null
    setIsListening(false)
  }, [])

  const startListening = useCallback(() => {
    setVoiceError(null)
    setPunjabiVoiceWarning(false)

    const SpeechRecognition = getSpeechRecognitionConstructor()
    if (!SpeechRecognition) {
      setVoiceError(
        "Voice input is not supported in this browser. Please use Chrome or type your message.",
      )
      return
    }

    let lang = getSpeechRecognitionLang(selectedLanguage)
    if (selectedLanguage === "pn") {
      setPunjabiVoiceWarning(true)
      lang = "pa-PK"
    }

    try {
      const recognition = new SpeechRecognition()
      recognition.continuous = false
      recognition.interimResults = true
      recognition.lang = lang
      recognition.maxAlternatives = 1

      pendingTranscriptRef.current = ""

      recognition.onstart = () => {
        setIsListening(true)
        setVoiceError(null)
      }

      recognition.onresult = (event: SpeechRecognitionEvent) => {
        let transcript = ""
        for (let i = event.resultIndex; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript
        }
        pendingTranscriptRef.current = transcript
        setInput(transcript)
      }

      recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
        setIsListening(false)
        if (event.error === "not-allowed" || event.error === "service-not-allowed") {
          setVoiceError(
            "Microphone is blocked. Please allow microphone permission in browser settings.",
          )
        } else if (event.error === "no-speech") {
          setVoiceError("No speech detected. Please try again.")
        } else if (selectedLanguage === "pn") {
          setVoiceError(
            "Punjabi voice support may be limited in this browser. Please type Punjabi or Roman Punjabi.",
          )
        } else {
          setVoiceError(`Voice error: ${event.error}. You can type your message instead.`)
        }
      }

      recognition.onend = () => {
        setIsListening(false)
        const transcript = pendingTranscriptRef.current.trim()
        if (transcript) {
          setInput(transcript)
          sendMessage(transcript, true)
        }
      }

      recognitionRef.current = recognition
      recognition.start()
    } catch {
      setVoiceError(
        "Microphone is blocked. Please allow microphone permission in browser settings.",
      )
    }
  }, [selectedLanguage, sendMessage])

  useEffect(() => {
    return () => {
      stopListening()
      stopSpeaking()
    }
  }, [stopListening, stopSpeaking])

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    sendMessage(input)
  }

  const speechSupported = typeof window !== "undefined" && !!getSpeechRecognitionConstructor()

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col bg-white">
      {/* Header */}
      <div className="shrink-0 border-b border-border px-4 py-3">
        <div className="flex items-center gap-3">
          <button type="button" onClick={onBack} className="rounded-full p-1 active:bg-muted">
            <ArrowLeft className="h-6 w-6 text-foreground" />
          </button>
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary">
            <span className="text-lg">🐔</span>
          </div>
          <div className="flex-1">
            <h4 className="font-semibold text-foreground">Murgh Bot AI</h4>
            <div className="flex items-center gap-1">
              <div className="h-2 w-2 rounded-full bg-green-500" />
              <span className="text-xs text-green-600">Online</span>
            </div>
          </div>
          {isSpeaking && (
            <button
              type="button"
              onClick={stopSpeaking}
              className="rounded-full bg-red-100 p-2"
              aria-label="Stop speaking"
            >
              <VolumeX className="h-5 w-5 text-red-600" />
            </button>
          )}
        </div>

        <div className="mt-3">
          <span className="text-xs font-medium text-muted-foreground">Language</span>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {CHAT_LANGUAGES.map((lang) => (
              <button
                key={lang.code}
                type="button"
                onClick={() => setSelectedLanguage(lang.code)}
                className={cn(
                  "rounded-full px-3 py-1 text-xs font-semibold transition-colors",
                  selectedLanguage === lang.code
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground",
                )}
              >
                {lang.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={cn(
              "group mb-4 max-w-[90%] rounded-2xl p-4",
              msg.role === "assistant"
                ? "mr-auto bg-muted text-foreground"
                : "ml-auto bg-primary text-primary-foreground",
            )}
          >
            <p className="whitespace-pre-line text-sm leading-relaxed">
              {msg.content || (isLoading && msg.role === "assistant" ? "..." : "")}
            </p>
            {msg.role === "assistant" && msg.content && (
              <button
                type="button"
                onClick={() =>
                  speakingMessageId === msg.id
                    ? stopSpeaking()
                    : speakMessage(msg.content, msg.id)
                }
                className="mt-2 flex items-center gap-1 text-xs font-medium text-primary"
              >
                {speakingMessageId === msg.id ? (
                  <>
                    <VolumeX className="h-3.5 w-3.5" />
                    Stop
                  </>
                ) : (
                  <>
                    <Volume2 className="h-3.5 w-3.5" />
                    Listen
                  </>
                )}
              </button>
            )}
          </div>
        ))}

        {isLoading && !messages.some((m) => m.role === "assistant" && m.content === "") && (
          <div className="mb-4 mr-auto flex max-w-[85%] items-center gap-2 rounded-2xl bg-muted px-4 py-3">
            <Loader2 className="h-4 w-4 animate-spin text-primary" />
            <span className="text-sm text-muted-foreground">Murgh Bot is thinking...</span>
          </div>
        )}

        {messages.length === 1 && !isLoading && (
          <div className="mt-2">
            <span className="text-xs font-semibold text-muted-foreground">Quick help</span>
            <div className="mt-2 flex flex-wrap gap-2">
              {QUICK_PROMPTS.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => sendMessage(item.prompt)}
                  className="rounded-full border border-border bg-card px-3 py-2 text-left text-xs font-medium text-foreground transition-colors hover:border-primary hover:bg-primary/5"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="shrink-0 border-t border-border bg-white p-4">
        {(voiceError || punjabiVoiceWarning) && (
          <p
            className={cn(
              "mb-2 text-xs",
              voiceError ? "text-red-600" : "text-amber-700",
            )}
          >
            {voiceError ||
              "Punjabi voice support may be limited. You can type Punjabi or Roman Punjabi."}
          </p>
        )}

        <p className="mb-2 text-[10px] leading-relaxed text-muted-foreground">{VOICE_NOTE}</p>

        {isListening ? (
          <div className="flex flex-col items-center gap-3 py-2">
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 animate-pulse rounded-full bg-red-500" />
              <span className="text-sm font-semibold text-foreground">Listening...</span>
            </div>
            <p className="max-w-full truncate px-2 text-center text-sm text-muted-foreground">
              {input || "Speak now..."}
            </p>
            <button
              type="button"
              onClick={stopListening}
              className="flex h-14 w-14 items-center justify-center rounded-full bg-red-500 text-white"
            >
              <Square className="h-6 w-6 fill-white" />
            </button>
            <span className="text-xs text-muted-foreground">Tap to stop — sends when you finish</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex items-center gap-2">
            <button
              type="button"
              onClick={isListening ? stopListening : startListening}
              disabled={isLoading || !speechSupported}
              title={
                speechSupported
                  ? "Voice input"
                  : "Voice input is not supported in this browser"
              }
              className={cn(
                "flex h-12 w-12 shrink-0 items-center justify-center rounded-full disabled:opacity-50",
                isListening ? "bg-red-500 text-white" : "bg-muted text-foreground",
              )}
            >
              <Mic className="h-5 w-5" />
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                selectedLanguage === "ur"
                  ? "مسئلہ لکھیں یا بولیں..."
                  : selectedLanguage === "pn"
                    ? "مسئلہ لکھو یا بولو..."
                    : "Type or speak your poultry issue..."
              }
              disabled={isLoading}
              className="flex-1 rounded-full border border-border bg-muted px-4 py-3 text-sm outline-none placeholder:text-muted-foreground focus:border-primary disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={isLoading || !input.trim()}
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground disabled:opacity-50"
            >
              {isLoading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <Send className="h-5 w-5" />
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
