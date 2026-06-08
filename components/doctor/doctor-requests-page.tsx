"use client"

import { MapPin, X, Check } from "lucide-react"
import { cn } from "@/lib/utils"
import {
  type DoctorConsultation,
  type RequestFilter,
  formatConsultDate,
  getFarmerName,
  getFarmName,
  getLocation,
  getStatusBadge,
  isUrgent,
} from "./types"

interface DoctorRequestsPageProps {
  consultations: DoctorConsultation[]
  filter: RequestFilter
  onFilterChange: (filter: RequestFilter) => void
  onAccept: (id: string) => void
  onDecline: (id: string) => void
}

export function DoctorRequestsPage({
  consultations,
  filter,
  onFilterChange,
  onAccept,
  onDecline,
}: DoctorRequestsPageProps) {
  const pending = consultations.filter((c) => c.status === "pending")
  const urgent = consultations.filter((c) => isUrgent(c) && c.status === "pending")
  const accepted = consultations.filter((c) =>
    ["accepted", "replied"].includes(c.status),
  )

  const filtered = consultations.filter((c) => {
    if (filter === "new") return c.status === "pending"
    if (filter === "urgent") return isUrgent(c) && c.status === "pending"
    return true
  })

  const filters: { id: RequestFilter; label: string }[] = [
    { id: "all", label: "ALL REQUESTS" },
    { id: "new", label: "NEW ONLY" },
    { id: "urgent", label: "URGENT ONLY" },
  ]

  return (
    <div className="flex-1 overflow-y-auto px-4 pb-4">
      <div className="pt-4">
        <h1 className="text-2xl font-extrabold text-foreground">Consultation Requests</h1>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Manage incoming farmer inquiries.
        </p>
      </div>

      <div className="mt-4 flex gap-2">
        <SummaryPill label="NEW" value={pending.length} theme="amber" />
        <SummaryPill label="URGENT" value={urgent.length} theme="red" />
        <SummaryPill label="ACCEPTED" value={accepted.length} theme="green" />
      </div>

      <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
        {filters.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => onFilterChange(f.id)}
            className={cn(
              "shrink-0 rounded-full border px-4 py-2 text-[10px] font-bold tracking-wide",
              filter === f.id
                ? "border-primary bg-primary text-white"
                : "border-border bg-white text-muted-foreground",
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="mt-4 space-y-3">
        {filtered.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            No requests match this filter
          </p>
        ) : (
          filtered.map((c) => (
            <RequestCard
              key={c.id}
              consultation={c}
              onAccept={() => onAccept(c.id)}
              onDecline={() => onDecline(c.id)}
            />
          ))
        )}
      </div>
    </div>
  )
}

function SummaryPill({
  label,
  value,
  theme,
}: {
  label: string
  value: number
  theme: "amber" | "red" | "green"
}) {
  const styles = {
    amber: "border-amber-200 bg-amber-50 text-amber-700",
    red: "border-red-200 bg-red-50 text-red-700",
    green: "border-green-200 bg-green-50 text-green-700",
  }

  return (
    <div
      className={cn(
        "flex flex-1 flex-col items-center rounded-xl border px-2 py-2",
        styles[theme],
      )}
    >
      <span className="text-[10px] font-bold">{label}</span>
      <span className="text-lg font-extrabold">{value}</span>
    </div>
  )
}

function RequestCard({
  consultation,
  onAccept,
  onDecline,
}: {
  consultation: DoctorConsultation
  onAccept: () => void
  onDecline: () => void
}) {
  const badge = getStatusBadge(consultation.status)
  const urgent = isUrgent(consultation)
  const symptoms =
    consultation.symptoms?.split("\n\n").pop() || consultation.title

  return (
    <div className="relative rounded-2xl border border-border/60 bg-white p-4 shadow-sm">
      {urgent && consultation.status === "pending" && (
        <span className="absolute right-3 top-3 rounded bg-red-600 px-2 py-0.5 text-[9px] font-bold text-white">
          URGENT ALERT
        </span>
      )}

      <div className="flex items-start justify-between gap-2 pr-20">
        <h3 className="font-bold text-foreground">{getFarmName(consultation)}</h3>
        <span className={cn("shrink-0 rounded px-2 py-0.5 text-[10px] font-bold", badge.className)}>
          {badge.label}
        </span>
      </div>

      <div className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
        <MapPin className="h-3.5 w-3.5 shrink-0" />
        <span>
          {getFarmerName(consultation)} - {getLocation(consultation)}
        </span>
      </div>

      <div className="mt-3 flex gap-4 text-xs">
        <div>
          <span className="text-muted-foreground">Bird Breed: </span>
          <span className="font-semibold capitalize">{consultation.bird_type || "Broilers"}</span>
        </div>
        <div>
          <span className="text-muted-foreground">Flock Count: </span>
          <span className="font-semibold">
            {(consultation.total_birds || 5000).toLocaleString()} Birds
          </span>
        </div>
      </div>

      <div className="mt-3 rounded-xl bg-muted/40 p-3">
        <p className="text-[10px] font-bold uppercase text-primary">Poultry Symptoms</p>
        <p className="mt-1 text-sm text-foreground">
          {consultation.title}: {symptoms}
        </p>
      </div>

      {consultation.status === "pending" && (
        <div className="mt-3 flex items-center justify-between">
          <span className="text-[11px] text-muted-foreground">
            {formatConsultDate(consultation.created_at)}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onDecline}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-border text-muted-foreground"
              aria-label="Decline"
            >
              <X className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onAccept}
              className="flex items-center gap-1 rounded-lg bg-primary px-4 py-2 text-xs font-bold text-white"
            >
              <Check className="h-3.5 w-3.5" />
              Accept
            </button>
          </div>
        </div>
      )}

      {consultation.status !== "pending" && (
        <p className="mt-3 text-[11px] text-muted-foreground">
          {formatConsultDate(consultation.created_at)}
        </p>
      )}
    </div>
  )
}
