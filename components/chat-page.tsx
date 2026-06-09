"use client"

import { useState, useEffect, useRef, useCallback, FormEvent } from "react"
import { ArrowLeft, Send, Mic, Square, Volume2, VolumeX, Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"
import {
  CHAT_LANGUAGES,
  QUICK_PROMPTS,
  getSpeechRecognitionLang,
  getSpeechRecognitionFallbacks,
  AudioCapture,
  getSpeechRecognitionConstructor,
  getMicrophoneBlockedMessage,
  getSafariVoiceHint,
  isVoiceInputSupported,
  requestMicrophoneAccess,
  shouldUseServerStt,
  transcribeAudioBlob,
  getTtsLanguage,
  speakText,
  stopAllSpeech,
  waitForVoices,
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
  "Urdu/Punjabi Listen uses server audio. Safari records your voice — tap stop when finished. Chrome has live captions."

function toApiMessages(messages: Message[]) {
  return messages
    .filter((m) => m.content.trim().length > 0)
    .map((m) => ({ role: m.role, content: m.content.trim() }))
}

function normalizeApiMessages(messages: { role: string; content: string }[]) {
  const cleaned = messages.filter((m) => m.content.trim().length > 0)
  const merged: { role: string; content: string }[] = []

  for (const msg of cleaned) {
    const last = merged[merged.length - 1]
    if (last && last.role === msg.role) {
      last.content = `${last.content}\n${msg.content}`
    } else {
      merged.push({ ...msg })
    }
  }

  return merged
}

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
  const [ttsWarning, setTtsWarning] = useState<string | null>(null)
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
  const audioCaptureRef = useRef<AudioCapture | null>(null)
  const useServerSttRef = useRef(shouldUseServerStt())
  const [isTranscribing, setIsTranscribing] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const initialMessageSent = useRef(false)
  const pendingTranscriptRef = useRef("")
  const voiceSentRef = useRef(false)
  const isLoadingRef = useRef(false)
  const pendingQueueRef = useRef<string[]>([])
  const messagesRef = useRef<Message[]>(messages)
  const selectedLanguageRef = useRef(selectedLanguage)

  selectedLanguageRef.current = selectedLanguage
  messagesRef.current = messages

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages, isLoading])

  useEffect(() => {
    waitForVoices()
  }, [])

  const stopSpeaking = useCallback(() => {
    stopAllSpeech()
    setIsSpeaking(false)
    setSpeakingMessageId(null)
  }, [])

  const speakMessage = useCallback(
    async (text: string, messageId: string, languageOverride?: ChatLanguage) => {
      if (!text.trim()) return

      stopSpeaking()
      setTtsWarning(null)

      const ttsLang = getTtsLanguage(
        languageOverride ?? selectedLanguageRef.current,
        text,
      )

      const result = await speakText(
        text,
        ttsLang,
        () => {
          setIsSpeaking(true)
          setSpeakingMessageId(messageId)
        },
        () => {
          setIsSpeaking(false)
          setSpeakingMessageId(null)
        },
      )

      if (!result.ok && result.warning) {
        setTtsWarning(result.warning)
      } else if (result.warning) {
        setTtsWarning(result.warning)
      }
    },
    [stopSpeaking],
  )

  const sendMessageInternal = useCallback(
    async (content: string, autoSpeakReply = true) => {
      const trimmed = content.trim()
      if (!trimmed) return

      const userMessage: Message = {
        id: `user-${Date.now()}`,
        role: "user",
        content: trimmed,
      }

      const assistantId = `assistant-${Date.now()}`
      const language = selectedLanguageRef.current
      const placeholder: Message = { id: assistantId, role: "assistant", content: "" }
      const nextMessages = [...messagesRef.current, userMessage, placeholder]
      const historyForApi = normalizeApiMessages(toApiMessages([...messagesRef.current, userMessage]))

      if (historyForApi.length === 0) {
        console.error("Chat: refusing to send empty message history")
        return
      }

      messagesRef.current = nextMessages
      setMessages(nextMessages)

      setInput("")
      isLoadingRef.current = true
      setIsLoading(true)

      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: historyForApi,
            language,
          }),
        })

        if (response.status === 503) {
          const err = await response.json()
          throw new Error(err.message || "GOOGLE_GENERATIVE_AI_API_KEY is missing")
        }

        if (!response.ok) {
          const err = await response.json().catch(() => ({}))
          throw new Error(
            err.message || err.error || `Failed to get response (${response.status})`,
          )
        }

        const reader = response.body?.getReader()
        if (!reader) {
          const text = (await response.text()).trim()
          if (!text) throw new Error("Empty response from AI")
          const updated = messagesRef.current.map((m) =>
            m.id === assistantId ? { ...m, content: text } : m,
          )
          messagesRef.current = updated
          setMessages(updated)
          if (autoSpeakReply) await speakMessage(text, assistantId, language)
          return
        }

        const decoder = new TextDecoder()
        let fullText = ""

        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          fullText += decoder.decode(value, { stream: true })
          const updated = messagesRef.current.map((m) =>
            m.id === assistantId ? { ...m, content: fullText } : m,
          )
          messagesRef.current = updated
          setMessages(updated)
        }

        fullText = fullText.trim()
        if (!fullText) {
          throw new Error("Empty response from AI. Please try again.")
        }

        if (autoSpeakReply) {
          await speakMessage(fullText, assistantId, language)
        }
      } catch (error) {
        console.error("Chat error:", error)
        const errText =
          error instanceof Error
            ? error.message
            : "I apologize, but I encountered an error. Please try again or consult a poultry veterinarian."

        const updated = messagesRef.current.map((m) =>
          m.id === assistantId ? { ...m, content: errText } : m,
        )
        messagesRef.current = updated
        setMessages(updated)
      } finally {
        isLoadingRef.current = false
        setIsLoading(false)

        const next = pendingQueueRef.current.shift()
        if (next) {
          void sendMessageInternal(next, true)
        }
      }
    },
    [speakMessage],
  )

  const sendMessage = useCallback(
    (content: string, autoSpeakReply = true) => {
      const trimmed = content.trim()
      if (!trimmed) return

      stopSpeaking()

      if (isLoadingRef.current) {
        pendingQueueRef.current.push(trimmed)
        setInput("")
        return
      }

      void sendMessageInternal(trimmed, autoSpeakReply)
    },
    [sendMessageInternal, stopSpeaking],
  )

  useEffect(() => {
    if (initialMessage && !initialMessageSent.current) {
      initialMessageSent.current = true
      sendMessage(initialMessage)
    }
  }, [initialMessage, sendMessage])

  const stopListening = useCallback(async () => {
    if (useServerSttRef.current && audioCaptureRef.current) {
      setIsListening(false)
      setIsTranscribing(true)
      setVoiceError(null)

      try {
        const blob = await audioCaptureRef.current.stop()
        audioCaptureRef.current = null
        const { text, error } = await transcribeAudioBlob(blob, selectedLanguageRef.current)

        if (error && !text) {
          setVoiceError(error)
          return
        }

        if (text) {
          setInput(text)
          sendMessage(text, true)
        }
      } catch {
        setVoiceError("Could not transcribe voice. Please type your message.")
      } finally {
        setIsTranscribing(false)
      }
      return
    }

    const recognition = recognitionRef.current
    recognitionRef.current = null
    if (recognition) {
      recognition.onend = null
      try {
        recognition.stop()
      } catch {
        /* ignore */
      }
    }
    setIsListening(false)
  }, [sendMessage])

  const startListening = useCallback(async () => {
    if (isLoadingRef.current) {
      setVoiceError("Please wait for the current reply to finish.")
      return
    }

    setVoiceError(null)
    setPunjabiVoiceWarning(false)
    stopSpeaking()

    const mic = await requestMicrophoneAccess()
    if (!mic.granted) {
      setVoiceError(getMicrophoneBlockedMessage())
      return
    }

    if (useServerSttRef.current) {
      try {
        const capture = new AudioCapture()
        await capture.start()
        audioCaptureRef.current = capture
        setIsListening(true)
        setVoiceError(null)
        setInput("")
      } catch {
        setVoiceError(getMicrophoneBlockedMessage())
      }
      return
    }

    const SpeechRecognition = getSpeechRecognitionConstructor()
    if (!SpeechRecognition) {
      setVoiceError(
        "Voice input is not supported in this browser. Please use Chrome or type your message.",
      )
      return
    }

    const language = selectedLanguageRef.current
    if (language === "pn") setPunjabiVoiceWarning(true)

    const locales = getSpeechRecognitionFallbacks(language)
    const lang = locales[0] ?? getSpeechRecognitionLang(language)

    try {
      const recognition = new SpeechRecognition()
      recognition.continuous = false
      recognition.interimResults = true
      recognition.lang = lang
      recognition.maxAlternatives = 1

      pendingTranscriptRef.current = ""
      voiceSentRef.current = false

      recognition.onstart = () => {
        setIsListening(true)
        setVoiceError(null)
        voiceSentRef.current = false
      }

      recognition.onresult = (event: SpeechRecognitionEvent) => {
        let transcript = ""
        for (let i = event.resultIndex; i < event.results.length; i++) {
          if (event.results[i].isFinal) {
            transcript += event.results[i][0].transcript
          } else {
            transcript += event.results[i][0].transcript
          }
        }
        pendingTranscriptRef.current = transcript
        setInput(transcript)
      }

      recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
        setIsListening(false)
        if (event.error === "aborted") return
        if (event.error === "not-allowed" || event.error === "service-not-allowed") {
          setVoiceError(getMicrophoneBlockedMessage())
        } else if (event.error === "no-speech") {
          setVoiceError("No speech detected. Please try again.")
        } else if (language === "ur") {
          setVoiceError(
            "Urdu voice may be limited in this browser. Try Chrome, or type in Urdu/Roman Urdu.",
          )
        } else if (language === "pn") {
          setVoiceError(
            "Punjabi voice support may be limited in this browser. Please type Punjabi or Roman Punjabi.",
          )
        } else {
          setVoiceError(`Voice error: ${event.error}. You can type your message instead.`)
        }
      }

      recognition.onend = () => {
        setIsListening(false)
        recognitionRef.current = null

        const transcript = pendingTranscriptRef.current.trim()
        if (!transcript || voiceSentRef.current) return

        voiceSentRef.current = true
        setInput(transcript)
        sendMessage(transcript, true)
      }

      recognitionRef.current = recognition
      recognition.start()
    } catch {
      setVoiceError(getMicrophoneBlockedMessage())
    }
  }, [sendMessage, stopSpeaking])

  useEffect(() => {
    return () => {
      audioCaptureRef.current?.cancel()
      audioCaptureRef.current = null
      stopListening()
      stopSpeaking()
    }
  }, [stopListening, stopSpeaking])

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    sendMessage(input)
  }

  const speechSupported = typeof window !== "undefined" && isVoiceInputSupported()

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col bg-white">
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
                onClick={() => {
                  setSelectedLanguage(lang.code)
                  selectedLanguageRef.current = lang.code
                }}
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
              {msg.content ||
                (isLoading && msg.role === "assistant" && msg.content === "" ? (
                  <span className="inline-flex items-center gap-2 text-muted-foreground">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Thinking...
                  </span>
                ) : (
                  ""
                ))}
            </p>
            {msg.role === "assistant" && msg.content && (
              <button
                type="button"
                onClick={() =>
                  speakingMessageId === msg.id
                    ? stopSpeaking()
                    : void speakMessage(msg.content, msg.id, selectedLanguage)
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

      <div className="shrink-0 border-t border-border bg-white p-4">
        {(voiceError || punjabiVoiceWarning || ttsWarning) && (
          <p
            className={cn(
              "mb-2 text-xs",
              voiceError ? "text-red-600" : "text-amber-700",
            )}
          >
            {voiceError ||
              ttsWarning ||
              "Punjabi voice support may be limited. You can type Punjabi or Roman Punjabi."}
          </p>
        )}

        <p className="mb-2 text-[10px] leading-relaxed text-muted-foreground">{VOICE_NOTE}</p>

        {isListening || isTranscribing ? (
          <div className="flex flex-col items-center gap-3 py-2">
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 animate-pulse rounded-full bg-red-500" />
              <span className="text-sm font-semibold text-foreground">
                {isTranscribing ? "Transcribing..." : "Recording..."}
              </span>
            </div>
            <p className="max-w-full truncate px-2 text-center text-sm text-muted-foreground">
              {isTranscribing
                ? "Converting your voice to text..."
                : useServerSttRef.current
                  ? getSafariVoiceHint()
                  : input || "Speak now..."}
            </p>
            <button
              type="button"
              onClick={() => void stopListening()}
              disabled={isTranscribing}
              className="flex h-14 w-14 items-center justify-center rounded-full bg-red-500 text-white disabled:opacity-60"
            >
              {isTranscribing ? (
                <Loader2 className="h-6 w-6 animate-spin" />
              ) : (
                <Square className="h-6 w-6 fill-white" />
              )}
            </button>
            <span className="text-xs text-muted-foreground">
              {isTranscribing ? "Please wait..." : "Tap to stop — sends when you finish"}
            </span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex items-center gap-2">
            <button
              type="button"
              onClick={isListening ? stopListening : startListening}
              disabled={!speechSupported}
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
