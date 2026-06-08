"use client"

import {
  ClipboardList,
  MessageSquare,
  TrendingUp,
  Star,
  ShieldCheck,
  X,
  Check,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { MOCK_DOCTOR_PROFILE } from "@/lib/doctor-mock-data"
import type { DoctorConsultation } from "./types"

interface DoctorDashboardProps {
  doctorName: string
  consultations: DoctorConsultation[]
  onViewAllRequests: () => void
  onAccept: (id: string) => void
  onDecline: (id: string) => void
  onAcceptAndChat: (id: string) => void
}

export function DoctorDashboard({
  doctorName,
  consultations,
  onViewAllRequests,
  onAccept,
  onDecline,
  onAcceptAndChat,
}: DoctorDashboardProps) {
  const pending = consultations.filter((c) => c.status === "pending")
  const active = consultations.filter((c) =>
    ["accepted", "replied"].includes(c.status),
  )
  const newRequests = pending.slice(0, 1)

  const stats = [
    {
      label: "Pending Requests",
      value: String(pending.length),
      icon: ClipboardList,
      iconBg: "bg-amber-100",
      iconColor: "text-amber-600",
    },
    {
      label: "Active Cases",
      value: String(active.length),
      icon: MessageSquare,
      iconBg: "bg-green-100",
      iconColor: "text-green-600",
    },
    {
      label: "Today's Revenue",
      value: `Rs. ${MOCK_DOCTOR_PROFILE.todayRevenue}`,
      icon: TrendingUp,
      iconBg: "bg-pink-100",
      iconColor: "text-pink-600",
      valueClass: "text-primary",
    },
    {
      label: "Avg Rating",
      value: MOCK_DOCTOR_PROFILE.rating.toFixed(2),
      icon: Star,
      iconBg: "bg-amber-100",
      iconColor: "text-amber-500",
    },
  ]

  return (
    <div className="flex-1 overflow-y-auto px-4 pb-4">
      <div className="pt-4">
        <h1 className="text-2xl font-extrabold text-foreground">Doctor Panel</h1>
        <p className="mt-0.5 text-sm text-muted-foreground">Welcome, {doctorName}</p>
      </div>

      <div className="relative mt-4 overflow-hidden rounded-2xl bg-primary px-4 py-4 text-white">
        <div className="relative z-10 flex items-start gap-3">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white/20 text-lg font-bold">
            UA
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold">{doctorName}</h2>
              <span className="rounded bg-white px-2 py-0.5 text-[10px] font-bold text-primary">
                VERIFIED
              </span>
            </div>
            <p className="mt-0.5 text-xs text-white/90">
              {MOCK_DOCTOR_PROFILE.specialty} • {MOCK_DOCTOR_PROFILE.location}
            </p>
            <p className="mt-1 flex items-center gap-1 text-xs">
              <Star className="h-3.5 w-3.5 fill-amber-300 text-amber-300" />
              {MOCK_DOCTOR_PROFILE.rating} ({MOCK_DOCTOR_PROFILE.experience} Yrs Experience)
            </p>
          </div>
        </div>
        <ShieldCheck className="absolute -right-2 top-1/2 h-24 w-24 -translate-y-1/2 text-white/10" />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-border/60 bg-white p-3 shadow-sm"
          >
            <div
              className={cn(
                "mb-2 flex h-9 w-9 items-center justify-center rounded-xl",
                stat.iconBg,
              )}
            >
              <stat.icon className={cn("h-4 w-4", stat.iconColor)} />
            </div>
            <p className="text-[11px] text-muted-foreground">{stat.label}</p>
            <p
              className={cn(
                "text-lg font-extrabold text-foreground",
                stat.valueClass,
              )}
            >
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-5 flex items-center justify-between">
        <h3 className="text-sm font-bold text-foreground">
          New Requests ({pending.length})
        </h3>
        <button
          type="button"
          onClick={onViewAllRequests}
          className="text-xs font-semibold text-primary"
        >
          View All
        </button>
      </div>

      {newRequests.length === 0 ? (
        <p className="mt-3 rounded-2xl border border-dashed border-border py-8 text-center text-sm text-muted-foreground">
          No new requests right now
        </p>
      ) : (
        newRequests.map((req) => (
          <RequestPreviewCard
            key={req.id}
            consultation={req}
            onDecline={() => onDecline(req.id)}
            onAcceptAndChat={() => onAcceptAndChat(req.id)}
            onAccept={() => onAccept(req.id)}
          />
        ))
      )}
    </div>
  )
}

function RequestPreviewCard({
  consultation,
  onDecline,
  onAcceptAndChat,
}: {
  consultation: DoctorConsultation
  onDecline: () => void
  onAcceptAndChat: () => void
  onAccept: () => void
}) {
  const farmerName = consultation.farmer?.full_name || "Farm Owner"
  const farmName = consultation.farm_name || "Poultry Farm"
  const birds = consultation.total_birds?.toLocaleString() || "—"
  const breed = consultation.bird_type || "Broilers"
  const description =
    consultation.symptoms?.split("\n\n").pop()?.slice(0, 120) || consultation.title

  return (
    <div className="mt-3 rounded-2xl border border-border/60 bg-white p-4 shadow-sm">
      <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
        Farm Owner
      </p>
      <p className="font-bold text-foreground">{farmerName}</p>
      <p className="mt-0.5 text-xs text-muted-foreground">
        {farmName} ({birds} Birds - {breed})
      </p>

      <div className="mt-3 rounded-xl bg-muted/50 p-3">
        <p className="text-[10px] font-semibold uppercase text-muted-foreground">
          Poultry issue
        </p>
        <p className="mt-0.5 font-bold text-foreground">{consultation.title}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
      </div>

      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={onDecline}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-primary py-2.5 text-sm font-semibold text-muted-foreground"
        >
          <X className="h-4 w-4" />
          Decline
        </button>
        <button
          type="button"
          onClick={onAcceptAndChat}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-primary py-2.5 text-sm font-semibold text-white"
        >
          <Check className="h-4 w-4" />
          Accept & Chat
        </button>
      </div>
    </div>
  )
}
