"use client"

import { useState, useEffect, useRef } from "react"
import {
  ArrowLeft,
  Send,
  Phone,
  Video,
  Paperclip,
  Mic,
  CheckCheck,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { createClient } from "@/lib/supabase/client"

function formatMessageTime(date: string) {
  return new Date(date).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  })
}

function getDoctorName(consultation: {
  doctor?: { full_name?: string } | null
  symptoms?: string
}) {
  if (consultation.doctor?.full_name) return consultation.doctor.full_name
  const match = consultation.symptoms?.match(/Requested doctor: ([^\n]+)/)
  return match?.[1]?.trim() || "Dr. Usman Ahmed"
}

function getDoctorInitials(name: string) {
  return name
    .replace(/^Dr\.\s*/i, "")
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase()
}

function getFarmerName(consultation: {
  farmer?: { full_name?: string } | null
  symptoms?: string
}) {
  if (consultation.farmer?.full_name) return consultation.farmer.full_name
  return "Malik Ahmed"
}

function getFarmerInitials(name: string) {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase()
}

interface ConsultationChatProps {
  consultation: {
    id: string
    title: string
    symptoms?: string
    status: string
    created_at: string
    doctor?: { id?: string; full_name?: string } | null
    farmer?: { id?: string; full_name?: string } | null
  }
  user: { id: string }
  farmName?: string
  viewerRole?: "farmer" | "doctor"
  onBack: () => void
}

export function ConsultationChat({
  consultation,
  user,
  farmName = "Al-Noor Poultry Farm",
  viewerRole = "farmer",
  onBack,
}: ConsultationChatProps) {
  const isDoctorView = viewerRole === "doctor"
  const [messages, setMessages] = useState<
    { id: string; sender_id: string; message: string; created_at: string }[]
  >([])
  const [newMessage, setNewMessage] = useState("")
  const [loading, setLoading] = useState(false)
  const [doctorTyping, setDoctorTyping] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const DOCTOR_SENDER = "doctor"

  const doctorName = getDoctorName(consultation)
  const farmerName = getFarmerName(consultation)
  const chatPartnerName = isDoctorView ? farmerName : doctorName
  const chatPartnerInitials = isDoctorView
    ? getFarmerInitials(farmerName)
    : getDoctorInitials(doctorName)
  const [consultStatus, setConsultStatus] = useState(consultation.status)
  const isActive = ["accepted", "replied"].includes(consultStatus)
  const isPending = consultStatus === "pending"
  const canChat = !["resolved", "rejected"].includes(consultation.status)

  useEffect(() => {
    loadMessages()
  }, [consultation.id])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  const loadMessages = async () => {
    const supabase = createClient()
    const { data } = await supabase
      .from("consultation_messages")
      .select("id, sender_id, message, created_at")
      .eq("consultation_id", consultation.id)
      .order("created_at", { ascending: true })

    if (data && data.length > 0) {
      setMessages(data)
      return
    }

    if (isActive && !isDoctorView) {
      setMessages([
        {
          id: "demo-1",
          sender_id: user.id,
          message: `Initial Issue: ${consultation.title}. Description: ${consultation.symptoms?.split("\n\n").pop()?.slice(0, 80) || consultation.title}`,
          created_at: consultation.created_at,
        },
        {
          id: "demo-2",
          sender_id: user.id,
          message: "hello",
          created_at: new Date(Date.now() - 120000).toISOString(),
        },
        {
          id: "demo-3",
          sender_id: user.id,
          message: "do you know about coughing chicks",
          created_at: new Date(Date.now() - 60000).toISOString(),
        },
        {
          id: "demo-4",
          sender_id: DOCTOR_SENDER,
          message:
            "Walaikum Assalam. I am reviewing the symptoms. Please ensure the flock has clean water. I am prescribing antibiotics.",
          created_at: new Date().toISOString(),
        },
      ])
    }
  }

  const fetchDoctorReply = async (userText: string) => {
    try {
      const res = await fetch("/api/consultation-reply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: userText,
          consultationTitle: consultation.title,
          symptoms: consultation.symptoms,
          doctorName,
        }),
      })
      const data = await res.json()
      return (
        data.reply ||
        "Walaikum Assalam. I am reviewing the symptoms. Please ensure the flock has clean water. I am prescribing antibiotics."
      )
    } catch {
      return "Walaikum Assalam. I am reviewing the symptoms. Please ensure the flock has clean water. I am prescribing antibiotics."
    }
  }

  const sendMessage = async () => {
    if (!newMessage.trim() || !canChat || loading) return

    const text = newMessage.trim()
    setNewMessage("")
    setLoading(true)

    const userMsg: (typeof messages)[0] = {
      id: `user-${Date.now()}`,
      sender_id: user.id,
      message: text,
      created_at: new Date().toISOString(),
    }

    setMessages((prev) => [...prev.filter((m) => !m.id.startsWith("demo-")), userMsg])

    const supabase = createClient()
    if (!consultation.id.startsWith("mock-")) {
      await supabase.from("consultation_messages").insert({
        consultation_id: consultation.id,
        sender_id: user.id,
        message: text,
      })
    }

    if (consultStatus === "pending" && !isDoctorView) {
      await supabase
        .from("consultations")
        .update({ status: "replied" })
        .eq("id", consultation.id)
      setConsultStatus("replied")
    }

    if (!isDoctorView) {
      setDoctorTyping(true)
      const replyText = await fetchDoctorReply(text)
      setDoctorTyping(false)

      const doctorMsg: (typeof messages)[0] = {
        id: `doctor-${Date.now()}`,
        sender_id: DOCTOR_SENDER,
        message: replyText,
        created_at: new Date().toISOString(),
      }

      setMessages((prev) => [...prev, doctorMsg])

      const doctorUserId = consultation.doctor?.id
      if (doctorUserId && !consultation.id.startsWith("mock-")) {
        await supabase.from("consultation_messages").insert({
          consultation_id: consultation.id,
          sender_id: doctorUserId,
          message: replyText,
        })
      }
    }

    setLoading(false)
  }

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col bg-[#f5f5f5]">
      {/* Header */}
      <div className="shrink-0 border-b border-border bg-white px-3 py-2.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            className="rounded-full p-1.5 text-foreground active:bg-muted"
            aria-label="Back"
          >
            <ArrowLeft className="h-6 w-6" />
          </button>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-blue-500 text-sm font-bold text-white">
            {chatPartnerInitials}
          </div>
          <div className="min-w-0 flex-1">
            <h4 className="truncate text-sm font-bold text-foreground">{chatPartnerName}</h4>
            {isDoctorView ? (
              <p className="truncate text-xs text-muted-foreground">{farmName}</p>
            ) : (
              <div className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-green-500" />
                <span className="text-xs text-green-600">
                  {isPending ? "Awaiting response" : "Online"}
                </span>
              </div>
            )}
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              className="rounded-full p-2 text-primary active:bg-primary/10"
              aria-label="Voice call"
            >
              <Phone className="h-5 w-5" />
            </button>
            <button
              type="button"
              className="rounded-full p-2 text-primary active:bg-primary/10"
              aria-label="Video call"
            >
              <Video className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-4">
        {isActive && (
          <div className="mb-4 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-center text-sm text-green-800">
            🤝 Consultation request accepted. Realtime encrypted chat is active.
          </div>
        )}

        {isPending && messages.length === 0 && !isDoctorView && (
          <div className="mb-4 rounded-xl border border-yellow-200 bg-yellow-50 px-4 py-3 text-center text-sm text-yellow-800">
            Your request was sent. {doctorName} will review and respond soon.
          </div>
        )}

        {messages.length === 0 && !isActive && !isPending && (
          <p className="py-8 text-center text-sm text-muted-foreground">No messages yet</p>
        )}

        {doctorTyping && (
          <div className="mb-3 flex flex-col items-start">
            <div className="rounded-2xl rounded-tl-sm border border-border bg-white px-4 py-3 shadow-sm">
              <div className="flex gap-1">
                <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground [animation-delay:0ms]" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground [animation-delay:150ms]" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground [animation-delay:300ms]" />
              </div>
            </div>
            <span className="mt-1 px-1 text-[11px] text-muted-foreground">
              {chatPartnerName} is typing...
            </span>
          </div>
        )}

        {messages.map((msg) => {
          const isOwnMessage = isDoctorView
            ? msg.sender_id === user.id ||
              msg.sender_id === "doctor" ||
              msg.sender_id === consultation.doctor?.id
            : msg.sender_id === user.id
          return (
            <div
              key={msg.id}
              className={cn("mb-3 flex flex-col", isOwnMessage ? "items-end" : "items-start")}
            >
              <div
                className={cn(
                  "max-w-[88%] px-4 py-2.5 text-sm leading-relaxed",
                  isOwnMessage
                    ? "rounded-2xl rounded-br-md bg-primary text-primary-foreground"
                    : "rounded-2xl rounded-tl-sm border border-border bg-white text-foreground shadow-sm",
                )}
              >
                {msg.message}
              </div>
              <div
                className={cn(
                  "mt-1 flex items-center gap-1 px-1 text-[11px] text-muted-foreground",
                  isOwnMessage && "flex-row-reverse",
                )}
              >
                <span>{formatMessageTime(msg.created_at)}</span>
                {isOwnMessage && <CheckCheck className="h-3.5 w-3.5 text-primary" />}
              </div>
            </div>
          )
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      {canChat && (
        <div className="shrink-0 border-t border-border bg-white px-3 py-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="shrink-0 rounded-full p-2 text-muted-foreground active:bg-muted"
              aria-label="Attach file"
            >
              <Paperclip className="h-5 w-5" />
            </button>
            <div className="relative flex-1">
              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && sendMessage()}
                placeholder="Type your message..."
                disabled={loading}
                className="w-full rounded-full border border-border bg-muted/60 py-3 pl-4 pr-11 text-sm outline-none placeholder:text-muted-foreground focus:border-primary disabled:opacity-50"
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                aria-label="Voice message"
              >
                <Mic className="h-4 w-4" />
              </button>
            </div>
            <button
              type="button"
              onClick={sendMessage}
              disabled={loading || !newMessage.trim()}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground disabled:opacity-50"
              aria-label="Send message"
            >
              <Send className="h-5 w-5" />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
