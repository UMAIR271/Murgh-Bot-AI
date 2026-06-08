"use client"

import { useState } from "react"
import { Calendar, ChevronRight } from "lucide-react"
import { cn } from "@/lib/utils"
import {
  type DoctorConsultation,
  formatConsultDate,
  getFarmName,
  getFarmerName,
  getStatusBadge,
} from "./types"

interface DoctorChatsPageProps {
  consultations: DoctorConsultation[]
  onOpenChat: (id: string) => void
}

export function DoctorChatsPage({ consultations, onOpenChat }: DoctorChatsPageProps) {
  const [tab, setTab] = useState<"active" | "completed">("active")

  const active = consultations.filter((c) =>
    ["accepted", "replied"].includes(c.status),
  )
  const completed = consultations.filter((c) =>
    ["resolved", "rejected"].includes(c.status),
  )
  const list = tab === "active" ? active : completed

  return (
    <div className="flex-1 overflow-y-auto px-4 pb-4">
      <div className="pt-4">
        <h1 className="text-2xl font-extrabold text-foreground">Consultations</h1>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Track and view in-app treatment history.
        </p>
      </div>

      <div className="mt-4 flex border-b border-border">
        <button
          type="button"
          onClick={() => setTab("active")}
          className={cn(
            "flex-1 border-b-2 pb-2 text-sm font-semibold transition-colors",
            tab === "active"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground",
          )}
        >
          Active Cases ({active.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("completed")}
          className={cn(
            "flex-1 border-b-2 pb-2 text-sm font-semibold transition-colors",
            tab === "completed"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground",
          )}
        >
          Completed / Past ({completed.length})
        </button>
      </div>

      <div className="mt-4 space-y-3">
        {list.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            No {tab === "active" ? "active" : "completed"} consultations
          </p>
        ) : (
          list.map((c) => (
            <ConsultationCard
              key={c.id}
              consultation={c}
              onOpenChat={() => onOpenChat(c.id)}
            />
          ))
        )}
      </div>
    </div>
  )
}

function ConsultationCard({
  consultation,
  onOpenChat,
}: {
  consultation: DoctorConsultation
  onOpenChat: () => void
}) {
  const badge = getStatusBadge(consultation.status)
  const description =
    consultation.symptoms?.split("\n\n").pop()?.slice(0, 100) || consultation.title
  const canChat = !["resolved", "rejected"].includes(consultation.status)

  return (
    <div className="rounded-2xl border border-border/60 bg-white p-4 shadow-sm">
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blue-500 text-sm font-bold text-white">
          {getFarmerName(consultation)
            .split(" ")
            .map((n) => n[0])
            .join("")
            .slice(0, 2)}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-bold text-foreground">{getFarmerName(consultation)}</p>
              <p className="text-xs text-muted-foreground">{getFarmName(consultation)}</p>
            </div>
            <span className={cn("shrink-0 rounded px-2 py-0.5 text-[10px] font-bold", badge.className)}>
              {badge.label}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-3">
        <p className="text-[10px] font-semibold uppercase text-muted-foreground">
          Reported Issue
        </p>
        <p className="mt-0.5 font-bold text-foreground">{consultation.title}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
      </div>

      <div className="mt-3 flex items-center justify-between">
        <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
          <Calendar className="h-3.5 w-3.5" />
          {formatConsultDate(consultation.created_at)}
        </div>
        {canChat && (
          <button
            type="button"
            onClick={onOpenChat}
            className="flex items-center gap-0.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-bold text-white"
          >
            Open Chat
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  )
}
