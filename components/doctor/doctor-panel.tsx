"use client"

import { useState, useEffect, useCallback } from "react"
import { createClient } from "@/lib/supabase/client"
import { Header } from "@/components/header"
import { ConsultationChat } from "@/components/consultation-chat"
import { DoctorShell, type DoctorTab } from "./doctor-shell"
import { DoctorDashboard } from "./doctor-dashboard"
import { DoctorRequestsPage } from "./doctor-requests-page"
import { DoctorChatsPage } from "./doctor-chats-page"
import { DoctorSettingsPage } from "./doctor-settings-page"
import { MOCK_DOCTOR_CONSULTATIONS, MOCK_DOCTOR_PROFILE } from "@/lib/doctor-mock-data"
import type { DoctorConsultation, RequestFilter } from "./types"
import { getFarmName, isUrgent } from "./types"

interface DoctorPanelProps {
  user: { id: string; email?: string }
  profile?: { full_name?: string; role?: string } | null
}

function enrichConsultation(row: Record<string, unknown>): DoctorConsultation {
  const farmer = row.farmer as { id?: string; full_name?: string } | null
  const symptoms = (row.symptoms as string) || ""
  return {
    id: row.id as string,
    title: (row.title as string) || "Consultation",
    symptoms,
    status: (row.status as string) || "pending",
    bird_type: (row.bird_type as string) || "broiler",
    total_birds: (row.total_birds as number) || 5000,
    created_at: (row.created_at as string) || new Date().toISOString(),
    farmer,
    farm_name: (row.farm_name as string) || "Al-Noor Poultry Farm",
    location: (row.location as string) || "Gujranwala, Punjab",
    urgent: isUrgent({ symptoms, title: row.title as string }),
    doctor_id: row.doctor_id as string | null,
  }
}

export function DoctorPanel({ user, profile }: DoctorPanelProps) {
  const doctorName = profile?.full_name
    ? profile.full_name.startsWith("Dr.")
      ? profile.full_name
      : `Dr. ${profile.full_name}`
    : MOCK_DOCTOR_PROFILE.name

  const [activeTab, setActiveTab] = useState<DoctorTab>("dashboard")
  const [requestFilter, setRequestFilter] = useState<RequestFilter>("all")
  const [consultations, setConsultations] = useState<DoctorConsultation[]>(MOCK_DOCTOR_CONSULTATIONS)
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null)

  const loadConsultations = useCallback(async () => {
    const supabase = createClient()
    const { data } = await supabase
      .from("consultations")
      .select(
        "id, title, symptoms, status, bird_type, total_birds, created_at, doctor_id, farmer:farmer_id(id, full_name)",
      )
      .or(`doctor_id.eq.${user.id},status.eq.pending`)
      .order("created_at", { ascending: false })

    if (data && data.length > 0) {
      setConsultations(data.map((row) => enrichConsultation(row as Record<string, unknown>)))
    }
  }, [user.id])

  useEffect(() => {
    loadConsultations()
  }, [loadConsultations])

  const pendingCount = consultations.filter((c) => c.status === "pending").length

  const acceptConsultation = async (id: string) => {
    if (id.startsWith("mock-")) {
      setConsultations((prev) =>
        prev.map((c) =>
          c.id === id ? { ...c, status: "replied", doctor_id: user.id } : c,
        ),
      )
      return
    }

    const supabase = createClient()
    await supabase
      .from("consultations")
      .update({ status: "replied", doctor_id: user.id })
      .eq("id", id)

    setConsultations((prev) =>
      prev.map((c) =>
        c.id === id ? { ...c, status: "replied", doctor_id: user.id } : c,
      ),
    )
  }

  const declineConsultation = async (id: string) => {
    if (id.startsWith("mock-")) {
      setConsultations((prev) =>
        prev.map((c) => (c.id === id ? { ...c, status: "rejected" } : c)),
      )
      return
    }

    const supabase = createClient()
    await supabase.from("consultations").update({ status: "rejected" }).eq("id", id)

    setConsultations((prev) =>
      prev.map((c) => (c.id === id ? { ...c, status: "rejected" } : c)),
    )
  }

  const handleAcceptAndChat = async (id: string) => {
    await acceptConsultation(id)
    setSelectedChatId(id)
    setActiveTab("chats")
  }

  const selectedConsultation = consultations.find((c) => c.id === selectedChatId)

  if (selectedConsultation) {
    return (
      <DoctorShell activeTab="chats" onTabChange={setActiveTab} hideNav>
        <ConsultationChat
          consultation={{
            id: selectedConsultation.id,
            title: selectedConsultation.title,
            symptoms: selectedConsultation.symptoms,
            status: selectedConsultation.status,
            created_at: selectedConsultation.created_at,
            doctor: { id: user.id, full_name: doctorName },
            farmer: selectedConsultation.farmer,
          }}
          user={user}
          farmName={getFarmName(selectedConsultation)}
          viewerRole="doctor"
          onBack={() => setSelectedChatId(null)}
        />
      </DoctorShell>
    )
  }

  return (
    <DoctorShell activeTab={activeTab} onTabChange={setActiveTab}>
      <Header role="DOCTOR" notificationCount={pendingCount || 2} />

      {activeTab === "dashboard" && (
        <DoctorDashboard
          doctorName={doctorName}
          consultations={consultations}
          onViewAllRequests={() => setActiveTab("requests")}
          onAccept={acceptConsultation}
          onDecline={declineConsultation}
          onAcceptAndChat={handleAcceptAndChat}
        />
      )}

      {activeTab === "requests" && (
        <DoctorRequestsPage
          consultations={consultations}
          filter={requestFilter}
          onFilterChange={setRequestFilter}
          onAccept={acceptConsultation}
          onDecline={declineConsultation}
        />
      )}

      {activeTab === "chats" && (
        <DoctorChatsPage
          consultations={consultations.filter((c) =>
            ["accepted", "replied", "resolved", "rejected"].includes(c.status),
          )}
          onOpenChat={setSelectedChatId}
        />
      )}

      {activeTab === "settings" && <DoctorSettingsPage doctorName={doctorName} />}
    </DoctorShell>
  )
}
