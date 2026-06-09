"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import { Languages, Mic, MicOff, Volume2, VolumeX, Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"
import {
  AudioCapture,
  getMicrophoneBlockedMessage,
  getSafariVoiceHint,
  getSpeechRecognitionConstructor,
  requestMicrophoneAccess,
  shouldUseServerStt,
  transcribeAudioBlob,
} from "@/lib/voice-chat"

export type VoiceLanguage = "en" | "ur" | "pn"

interface VoiceListeningScreenProps {
  onEnd: (transcript: string, language: VoiceLanguage) => void
  onCancel: () => void
}

const languages: { code: VoiceLanguage; label: string }[] = [
  { code: "en", label: "EN" },
  { code: "ur", label: "اردو" },
  { code: "pn", label: "پنجابی" },
]

function recognitionLang(language: VoiceLanguage): string {
  switch (language) {
    case "en":
      return "en-US"
    case "ur":
      return "ur-PK"
    case "pn":
      return "pa-PK"
  }
}

function formatTime(seconds: number) {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`
}

export function VoiceListeningScreen({ onEnd, onCancel }: VoiceListeningScreenProps) {
  const [language, setLanguage] = useState<VoiceLanguage>("ur")
  const [elapsed, setElapsed] = useState(0)
  const [isMuted, setIsMuted] = useState(false)
  const [speakerOff, setSpeakerOff] = useState(false)
  const [isListening, setIsListening] = useState(false)
  const [isEnding, setIsEnding] = useState(false)
  const [transcript, setTranscript] = useState("")
  const [voiceError, setVoiceError] = useState<string | null>(null)
  const [micReady, setMicReady] = useState(false)
  const [enablingMic, setEnablingMic] = useState(false)

  const recognitionRef = useRef<SpeechRecognition | null>(null)
  const audioCaptureRef = useRef<AudioCapture | null>(null)
  const useServerSttRef = useRef(shouldUseServerStt())
  const transcriptRef = useRef("")
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const endingRef = useRef(false)
  const completedRef = useRef(false)
  const isMutedRef = useRef(false)
  const languageRef = useRef<VoiceLanguage>("ur")
  const onEndRef = useRef(onEnd)

  onEndRef.current = onEnd
  isMutedRef.current = isMuted
  languageRef.current = language

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
  }, [])

  const stopRecognition = useCallback(() => {
    audioCaptureRef.current?.cancel()
    audioCaptureRef.current = null

    const recognition = recognitionRef.current
    recognitionRef.current = null
    if (!recognition) return

    recognition.onend = null
    recognition.onresult = null
    recognition.onerror = null

    try {
      recognition.abort()
    } catch {
      try {
        recognition.stop()
      } catch {
        /* ignore */
      }
    }
  }, [])

  const completeSession = useCallback(
    (text: string) => {
      if (completedRef.current) return
      completedRef.current = true
      endingRef.current = true
      setIsEnding(false)
      setIsListening(false)
      clearTimer()
      stopRecognition()
      onEndRef.current(text.trim(), languageRef.current)
    },
    [clearTimer, stopRecognition],
  )

  const startRecognition = useCallback((langOverride?: VoiceLanguage) => {
    if (isMutedRef.current || endingRef.current) return

    const activeLang = langOverride ?? languageRef.current
    setVoiceError(null)
    const SpeechRecognition = getSpeechRecognitionConstructor()

    if (!SpeechRecognition) {
      setVoiceError(
        "Voice input is not supported in this browser. Please use Chrome or tap TAP TO CHAT to type.",
      )
      return
    }

    try {
      const recognition = new SpeechRecognition()
      recognition.continuous = true
      recognition.interimResults = true
      recognition.lang = recognitionLang(activeLang)
      recognition.maxAlternatives = 1

      recognition.onstart = () => {
        setIsListening(true)
        setVoiceError(null)
        if (!timerRef.current) {
          timerRef.current = setInterval(() => {
            setElapsed((prev) => prev + 1)
          }, 1000)
        }
      }

      recognition.onresult = (event: SpeechRecognitionEvent) => {
        let text = ""
        for (let i = 0; i < event.results.length; i++) {
          text += event.results[i][0].transcript
        }
        transcriptRef.current = text
        setTranscript(text)
      }

      recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
        if (endingRef.current) return

        if (event.error === "not-allowed" || event.error === "service-not-allowed") {
          setVoiceError(getMicrophoneBlockedMessage())
          setMicReady(false)
          setIsListening(false)
        } else if (event.error === "no-speech" && !endingRef.current) {
          setVoiceError("No speech heard yet. Keep speaking, then tap the red button.")
        } else if (event.error !== "aborted") {
          setVoiceError(`Voice error: ${event.error}. Tap red button to continue to chat.`)
        }
      }

      recognition.onend = () => {
        if (endingRef.current) {
          const finalText = transcriptRef.current.trim()
          completeSession(finalText)
          return
        }
        if (!isMutedRef.current && recognitionRef.current === recognition) {
          try {
            recognition.start()
          } catch {
            setIsListening(false)
          }
        }
      }

      recognitionRef.current = recognition
      recognition.start()
    } catch {
      setVoiceError(getMicrophoneBlockedMessage())
      setMicReady(false)
    }
  }, [completeSession])

  const startServerRecording = useCallback(async () => {
    try {
      const capture = new AudioCapture()
      await capture.start()
      audioCaptureRef.current = capture
      setMicReady(true)
      setIsListening(true)
      setVoiceError(null)
      if (!timerRef.current) {
        timerRef.current = setInterval(() => {
          setElapsed((prev) => prev + 1)
        }, 1000)
      }
    } catch {
      setMicReady(false)
      setIsListening(false)
      setVoiceError(getMicrophoneBlockedMessage())
    }
  }, [])

  const enableMicrophone = useCallback(async () => {
    setEnablingMic(true)
    setVoiceError(null)

    const { granted, error } = await requestMicrophoneAccess()
    setEnablingMic(false)

    if (!granted) {
      setMicReady(false)
      if (error === "unsupported") {
        setVoiceError(
          "Voice input is not supported in this browser. Please use Chrome or tap TAP TO CHAT to type.",
        )
      } else {
        setVoiceError(getMicrophoneBlockedMessage())
      }
      return
    }

    endingRef.current = false
    completedRef.current = false

    if (useServerSttRef.current) {
      await startServerRecording()
      return
    }

    setMicReady(true)
    startRecognition()
  }, [startRecognition, startServerRecording])

  useEffect(() => {
    return () => {
      endingRef.current = true
      completedRef.current = true
      stopRecognition()
      clearTimer()
    }
  }, [stopRecognition, clearTimer])

  const restartListening = (newLang?: VoiceLanguage) => {
    if (isEnding || !micReady) return
    const lang = newLang ?? language
    if (newLang) {
      setLanguage(newLang)
      languageRef.current = newLang
    }
    setTranscript("")
    transcriptRef.current = ""
    endingRef.current = false
    completedRef.current = false
    stopRecognition()
    setTimeout(() => {
      if (useServerSttRef.current) {
        void startServerRecording()
      } else {
        startRecognition(lang)
      }
    }, 250)
  }

  const finishSession = async () => {
    if (isEnding || endingRef.current || completedRef.current) return

    endingRef.current = true
    setIsEnding(true)
    setVoiceError(null)

    if (useServerSttRef.current && audioCaptureRef.current) {
      try {
        const blob = await audioCaptureRef.current.stop()
        audioCaptureRef.current = null
        setIsListening(false)

        const { text, error } = await transcribeAudioBlob(blob, languageRef.current)
        if (error && !text) {
          setVoiceError(error)
          setIsEnding(false)
          endingRef.current = false
          return
        }

        transcriptRef.current = text
        setTranscript(text)
        completeSession(text)
      } catch {
        setVoiceError("Could not process voice. Please try again or use chat to type.")
        setIsEnding(false)
        endingRef.current = false
      }
      return
    }

    const recognition = recognitionRef.current

    if (recognition) {
      try {
        recognition.stop()
      } catch {
        completeSession(transcriptRef.current.trim())
        return
      }

      setTimeout(() => {
        completeSession(transcriptRef.current.trim())
      }, 800)
    } else {
      completeSession(transcriptRef.current.trim())
    }
  }

  const handleCancel = () => {
    endingRef.current = true
    setIsEnding(true)
    stopRecognition()
    clearTimer()
    onCancel()
  }

  return (
    <div className="relative z-10 flex h-full min-h-full flex-col bg-[#0a0a0a] text-white">
      <div className="flex items-center justify-between px-5 pt-3">
        <div className="flex items-center gap-2">
          <span
            className={cn(
              "h-2 w-2 rounded-full",
              isListening && !isMuted && !isEnding
                ? "animate-pulse bg-[#22c55e]"
                : "bg-gray-600",
            )}
          />
          <div>
            <p className="text-xs font-bold tracking-wider text-[#22c55e]">
              {isEnding ? "PROCESSING" : micReady ? "LISTENING" : "READY"}
            </p>
            <p className="text-[10px] text-[#22c55e]/80">
              {isEnding ? "(بھیجا جا رہا ہے)" : micReady ? "(سن رہا ہوں)" : "(مائیکروفون آن کریں)"}
            </p>
          </div>
        </div>
        <div className="rounded-full bg-[#1a1a1a] px-3 py-1 font-mono text-sm text-gray-300">
          {formatTime(elapsed)}
        </div>
      </div>

      <div className="relative flex flex-1 flex-col items-center justify-center px-6 pointer-events-none">
        <div className="absolute inset-0 flex items-center justify-center">
          {[1, 2, 3].map((ring) => (
            <div
              key={ring}
              className="absolute animate-voice-pulse rounded-full border border-[#22c55e]/20"
              style={{
                width: `${140 + ring * 56}px`,
                height: `${140 + ring * 56}px`,
                animationDuration: `${2 + ring * 0.4}s`,
                animationDelay: `${ring * 0.3}s`,
              }}
            />
          ))}
        </div>

        <div className="relative z-10 flex h-36 w-36 flex-col items-center justify-center rounded-full border-2 border-[#22c55e] bg-[#111] shadow-[0_0_40px_rgba(34,197,94,0.25)]">
          <span className="text-4xl">🐔</span>
          <p className="mt-1 text-center text-[11px] font-bold leading-tight tracking-wide">
            MURGH BOT
            <br />
            AI
          </p>
          <div className="mt-2 flex items-end justify-center gap-0.5">
            {[4, 8, 5, 10, 6, 12, 7, 9, 5].map((h, i) => (
              <span
                key={i}
                className={cn(
                  "w-0.5 rounded-full bg-[#22c55e]",
                  isListening && !isMuted && !isEnding && "animate-voice-bar",
                )}
                style={{
                  height: `${h}px`,
                  animationDelay: `${i * 0.08}s`,
                }}
              />
            ))}
          </div>
        </div>

        <p
          className="relative z-10 mt-8 max-w-[280px] text-center text-lg leading-relaxed text-gray-400"
          dir="rtl"
        >
          ..بولنا شروع کریں، بوٹ خود بخود سننے گا
        </p>

        {transcript ? (
          <p
            className="relative z-10 mt-4 max-h-24 overflow-y-auto px-2 text-center text-sm leading-relaxed text-[#a3e635]"
            dir="auto"
          >
            {transcript}
          </p>
        ) : (
          <p className="relative z-10 mt-4 text-center text-xs text-gray-500">
            {useServerSttRef.current
              ? "Speak now — your words are transcribed when you tap the red button"
              : "Your words will appear here as you speak…"}
          </p>
        )}
      </div>

      <div className="relative z-20 space-y-4 px-5 pb-6">
        {!micReady && !isEnding && (
          <>
            <button
              type="button"
              disabled={enablingMic}
              onClick={enableMicrophone}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#22c55e] px-4 py-4 text-sm font-bold text-black transition-transform active:scale-[0.98] disabled:opacity-70"
            >
              {enablingMic ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <Mic className="h-5 w-5" />
              )}
              {enablingMic ? "Allowing microphone…" : "Enable Microphone"}
            </button>
            {useServerSttRef.current && (
              <p className="text-center text-[10px] text-gray-500">{getSafariVoiceHint()}</p>
            )}
          </>
        )}

        {voiceError && (
          <p className="rounded-lg bg-red-950/80 px-3 py-2 text-center text-xs text-red-300">
            {voiceError}
          </p>
        )}

        <div className="flex items-center justify-between rounded-2xl border border-[#2a2a2a] bg-[#141414] px-4 py-3">
          <div className="flex items-center gap-2 text-gray-400">
            <Languages className="h-4 w-4" />
            <span className="text-xs font-semibold tracking-wider">LANG</span>
          </div>
          <div className="flex items-center gap-2">
            {languages.map((lang) => (
              <button
                key={lang.code}
                type="button"
                disabled={isEnding}
                onClick={() => restartListening(lang.code)}
                className={cn(
                  "rounded-full px-3 py-1 text-xs font-semibold transition-colors disabled:opacity-50",
                  language === lang.code
                    ? "bg-primary text-primary-foreground"
                    : "text-gray-400 hover:text-white",
                )}
              >
                {lang.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-center gap-8">
          <button
            type="button"
            disabled={isEnding}
            onClick={() => {
              const next = !isMuted
              setIsMuted(next)
              isMutedRef.current = next
              if (next) {
                stopRecognition()
                setIsListening(false)
              } else if (micReady) {
                endingRef.current = false
                startRecognition()
              } else {
                void enableMicrophone()
              }
            }}
            className="flex h-14 w-14 items-center justify-center rounded-full bg-[#1f1f1f] text-gray-300 transition-colors hover:bg-[#2a2a2a] disabled:opacity-50"
            aria-label={isMuted ? "Unmute microphone" : "Mute microphone"}
          >
            {isMuted ? <MicOff className="h-6 w-6" /> : <Mic className="h-6 w-6" />}
          </button>

          <button
            type="button"
            disabled={isEnding}
            onClick={finishSession}
            className="relative z-30 flex h-[72px] w-[72px] items-center justify-center rounded-full bg-primary text-white shadow-lg shadow-primary/40 transition-transform active:scale-95 disabled:opacity-80"
            aria-label="End voice session and send to Murgh Bot"
          >
            {isEnding ? (
              <Loader2 className="h-8 w-8 animate-spin" />
            ) : (
              <MicOff className="h-8 w-8" />
            )}
          </button>

          <button
            type="button"
            disabled={isEnding}
            onClick={() => setSpeakerOff((s) => !s)}
            className="flex h-14 w-14 items-center justify-center rounded-full bg-[#1f1f1f] text-gray-300 transition-colors hover:bg-[#2a2a2a] disabled:opacity-50"
            aria-label={speakerOff ? "Turn speaker on" : "Turn speaker off"}
          >
            {speakerOff ? <VolumeX className="h-6 w-6" /> : <Volume2 className="h-6 w-6" />}
          </button>
        </div>

        <p className="text-center text-[10px] text-gray-500">
          Tap the red button when finished — opens chat with Murgh Bot
        </p>

        <button
          type="button"
          disabled={isEnding}
          onClick={handleCancel}
          className="w-full text-center text-[10px] tracking-widest text-gray-500 hover:text-gray-400 disabled:opacity-50"
        >
          CANCEL SESSION
        </button>

        <p className="text-center text-[9px] tracking-[0.2em] text-gray-600">
          HANDS-FREE VOICE SESSION • POWERED BY GEMINI
        </p>
      </div>
    </div>
  )
}
