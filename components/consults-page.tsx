"use client"

import { useState, useEffect, useCallback } from "react"
import { Calendar, ChevronRight, Plus, MessageCircle } from "lucide-react"
import { Header } from "./header"
import { ConsultationChat } from "./consultation-chat"
import { cn } from "@/lib/utils"
import { withQueryTimeout } from "@/lib/fetch-with-timeout"

interface ConsultsPageProps {
  user?: { id: string; full_name?: string } | null
  profile?: { farm_name?: string } | null
  onChatOpenChange?: (open: boolean) => void
}

function getDoctorName(consultation: {
  doctor?: { full_name?: string } | null
  symptoms?: string
}) {
  if (consultation.doctor?.full_name) return consultation.doctor.full_name
  const match = consultation.symptoms?.match(/Requested doctor: ([^\n]+)/)
  return match?.[1]?.trim() || "Awaiting Doctor"
}

function formatConsultDate(date: string) {
  const d = new Date(date)
  return `${d.toLocaleDateString()} ${d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit", hour12: true })}`
}

function getIssueDescription(symptoms?: string) {
  if (!symptoms) return ""
  const lines = symptoms.split("\n\n")
  const last = lines[lines.length - 1]
  return last.length > 120 ? `${last.slice(0, 120)}...` : last
}

function StatusBadge({ status }: { status: string }) {
  if (status === "pending") {
    return (
      <span className="rounded-md bg-yellow-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-yellow-700">
        Pending
      </span>
    )
  }
  if (["accepted", "replied"].includes(status)) {
    return (
      <span className="rounded-md bg-green-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-green-700">
        Active
      </span>
    )
  }
  if (status === "resolved") {
    return (
      <span className="rounded-md bg-gray-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-gray-600">
        Resolved
      </span>
    )
  }
  return (
    <span className="rounded-md bg-red-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-red-700">
      {status}
    </span>
  )
}

export function ConsultsPage({ user, profile, onChatOpenChange }: ConsultsPageProps) {
  const [activeTab, setActiveTab] = useState<"active" | "completed">("active")
  const [consultations, setConsultations] = useState<any[]>([])
  const [selectedConsult, setSelectedConsult] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  const farmName = profile?.farm_name || "Al-Noor Poultry Farm"

  const loadConsultations = useCallback(async () => {
    if (!user) {
      setConsultations([])
      setLoadError(null)
      setLoading(false)
      return
    }

    setLoading(true)
    setLoadError(null)

    try {
      const res = await withQueryTimeout(fetch("/api/consultations", { credentials: "include" }))
      const body = (await res.json()) as { consultations?: unknown[]; error?: string }

      if (!res.ok) {
        console.error("Consultations load error:", body.error)
        setLoadError(body.error || "Could not load consultations. Please try again.")
        setConsultations([])
        return
      }

      setConsultations(body.consultations || [])
    } catch (err) {
      console.error("Consultations load failed:", err)
      setLoadError("Connection timed out. Check your internet and tap Retry.")
      setConsultations([])
    } finally {
      setLoading(false)
    }
  }, [user?.id])

  useEffect(() => {
    loadConsultations()
  }, [loadConsultations])

  useEffect(() => {
    onChatOpenChange?.(!!selectedConsult)
  }, [selectedConsult, onChatOpenChange])

  const activeCases = consultations.filter((c) =>
    ["pending", "accepted", "replied"].includes(c.status),
  )
  const completedCases = consultations.filter((c) =>
    ["resolved", "rejected"].includes(c.status),
  )
  const currentCases = activeTab === "active" ? activeCases : completedCases

  const openChat = (consultation: any) => setSelectedConsult(consultation)

  if (selectedConsult) {
    return (
      <ConsultationChat
        consultation={selectedConsult}
        user={user!}
        farmName={farmName}
        onBack={() => {
          setSelectedConsult(null)
          loadConsultations()
        }}
      />
    )
  }

  return (
    <div className="relative flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      <div className="min-h-0 flex-1 overflow-y-auto pb-4">
        <Header notificationCount={2} />

        <div className="px-4 py-2">
          <h2 className="text-2xl font-bold text-foreground">Consultations</h2>
          <p className="text-sm text-muted-foreground">
            Track and view in-app treatment history
          </p>
        </div>

        {/* Tabs */}
        <div className="mx-4 mt-3 flex border-b border-border">
          <button
            type="button"
            onClick={() => setActiveTab("active")}
            className={cn(
              "flex-1 pb-3 text-sm font-semibold transition-colors",
              activeTab === "active"
                ? "border-b-2 border-primary text-primary"
                : "text-muted-foreground",
            )}
          >
            Active Cases ({activeCases.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("completed")}
            className={cn(
              "flex-1 pb-3 text-sm font-semibold transition-colors",
              activeTab === "completed"
                ? "border-b-2 border-primary text-primary"
                : "text-muted-foreground",
            )}
          >
            Completed / Past ({completedCases.length})
          </button>
        </div>

        <div className="mt-4 space-y-4 px-4">
          {loading ? (
            <div className="flex flex-col items-center gap-3 py-12">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
              <p className="text-sm text-muted-foreground">Loading consultations...</p>
            </div>
          ) : loadError ? (
            <div className="py-12 text-center">
              <p className="text-sm text-red-600">{loadError}</p>
              <button
                type="button"
                onClick={loadConsultations}
                className="mt-3 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
              >
                Retry
              </button>
            </div>
          ) : currentCases.length === 0 ? (
            <div className="py-12 text-center">
              <MessageCircle className="mx-auto mb-3 h-12 w-12 text-muted-foreground opacity-50" />
              <p className="text-muted-foreground">
                No {activeTab === "active" ? "active" : "completed"} consultations
              </p>
            </div>
          ) : (
            currentCases.map((consultation) => (
              <div
                key={consultation.id}
                className="rounded-2xl border border-border bg-card p-4 shadow-sm"
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-blue-500 text-sm font-bold text-white">
                    {getDoctorName(consultation)
                      .replace(/^Dr\.\s*/i, "")
                      .split(" ")
                      .map((n: string) => n[0])
                      .join("")
                      .slice(0, 2)
                      .toUpperCase() || "?"}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="font-bold text-foreground">
                          {getDoctorName(consultation)}
                        </h4>
                        <p className="text-xs text-muted-foreground">{farmName}</p>
                      </div>
                      <StatusBadge status={consultation.status} />
                    </div>
                  </div>
                </div>

                <div className="mt-4 border-t border-border pt-3">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    Reported Issue
                  </span>
                  <h5 className="mt-1 font-bold text-foreground">{consultation.title}</h5>
                  <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                    {getIssueDescription(consultation.symptoms) || consultation.symptoms}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Calendar className="h-4 w-4" />
                    <span>{formatConsultDate(consultation.created_at)}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => openChat(consultation)}
                    className="flex items-center gap-1 rounded-lg bg-primary px-4 py-2 text-sm font-bold text-primary-foreground transition-transform active:scale-95"
                  >
                    Open Chat
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
