"use client"

import { useState } from "react"
import { Star, Calendar, SlidersHorizontal } from "lucide-react"
import { cn } from "@/lib/utils"
import { MOCK_DOCTOR_PROFILE } from "@/lib/doctor-mock-data"

interface DoctorSettingsPageProps {
  doctorName: string
}

export function DoctorSettingsPage({ doctorName }: DoctorSettingsPageProps) {
  const [online, setOnline] = useState(true)
  const [inApp, setInApp] = useState(true)
  const [whatsapp, setWhatsapp] = useState(true)

  return (
    <div className="flex-1 overflow-y-auto px-4 pb-4">
      <div className="pt-4">
        <h1 className="text-2xl font-extrabold text-foreground">Doctor Settings</h1>
        <p className="mt-0.5 text-sm text-muted-foreground">Manage schedules and earnings</p>
      </div>

      <div className="mt-4 rounded-2xl border border-border/60 bg-white p-4 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-lg font-bold text-primary">
            UA
          </div>
          <div>
            <p className="font-bold text-foreground">{doctorName}</p>
            <p className="text-[10px] font-bold uppercase text-primary">Avian Specialist</p>
            <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              <span>4.80 rating</span>
              <span>•</span>
              <span>{MOCK_DOCTOR_PROFILE.totalConsultations} Consultations</span>
            </div>
          </div>
        </div>
      </div>

      <SectionTitle>Consultation Access</SectionTitle>
      <div className="space-y-3 rounded-2xl border border-border/60 bg-white p-4 shadow-sm">
        <ToggleRow
          title="Online Availability"
          description="Show active status to farmers"
          checked={online}
          onChange={setOnline}
        />
        <ToggleRow
          title="In-App consultations"
          description="Receive chats and call requests"
          checked={inApp}
          onChange={setInApp}
        />
        <ToggleRow
          title="WhatsApp Consultations"
          description="Receive direct WhatsApp alerts"
          checked={whatsapp}
          onChange={setWhatsapp}
        />
      </div>

      <SectionTitle>Earnings & Payouts</SectionTitle>
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-muted/50 p-4">
          <p className="text-xs text-muted-foreground">Consultation Fee</p>
          <p className="mt-1 text-lg font-extrabold text-foreground">
            Rs. {MOCK_DOCTOR_PROFILE.fee}
          </p>
        </div>
        <div className="rounded-2xl bg-muted/50 p-4">
          <p className="text-xs text-muted-foreground">Wallet Balance</p>
          <p className="mt-1 text-lg font-extrabold text-green-600">
            Rs. {MOCK_DOCTOR_PROFILE.walletBalance.toLocaleString()}
          </p>
        </div>
      </div>

      <div className="mt-4 space-y-1 rounded-2xl border border-border/60 bg-white shadow-sm">
        <SettingsRow
          icon={<Calendar className="h-5 w-5 text-muted-foreground" />}
          label="Availability Schedule"
          value="Mon - Sat"
          valueClass="text-primary font-semibold"
        />
        <SettingsRow
          icon={<SlidersHorizontal className="h-5 w-5 text-muted-foreground" />}
          label="Consultation Fee Configuration"
          value={`Rs. ${MOCK_DOCTOR_PROFILE.fee}`}
        />
      </div>
    </div>
  )
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <p className="mb-2 mt-5 text-[11px] font-bold uppercase tracking-wide text-primary">
      {children}
    </p>
  )
}

function ToggleRow({
  title,
  description,
  checked,
  onChange,
}: {
  title: string
  description: string
  checked: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div>
        <p className="text-sm font-semibold text-foreground">{title}</p>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn(
          "flex h-7 w-12 shrink-0 items-center rounded-full p-0.5 transition-colors duration-200",
          checked ? "bg-primary" : "bg-muted",
        )}
      >
        <span
          className={cn(
            "block h-6 w-6 rounded-full bg-white shadow-md transition-transform duration-200 ease-in-out",
            checked ? "translate-x-5" : "translate-x-0",
          )}
        />
      </button>
    </div>
  )
}

function SettingsRow({
  icon,
  label,
  value,
  valueClass = "text-muted-foreground",
}: {
  icon: React.ReactNode
  label: string
  value: string
  valueClass?: string
}) {
  return (
    <button
      type="button"
      className="flex w-full items-center justify-between px-4 py-3.5 text-left active:bg-muted/50"
    >
      <div className="flex items-center gap-3">
        {icon}
        <span className="text-sm font-medium text-foreground">{label}</span>
      </div>
      <span className={`text-sm ${valueClass}`}>{value}</span>
    </button>
  )
}
