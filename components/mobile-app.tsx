"use client"

import { useState, useEffect } from "react"
import { MobileShell } from "./mobile-shell"
import { AppHomePage } from "./app-home-page"
import { DoctorsPage } from "./doctors-page"
import { ConsultsPage } from "./consults-page"
import { ProfilePage } from "./profile-page"
import { ChatPage } from "./chat-page"
import { VoiceListeningScreen, type VoiceLanguage } from "./voice-listening-screen"
import { requestMicrophoneAccess } from "@/lib/voice-chat"
import { AdminDashboard } from "./admin-dashboard"
import { DoctorPanel } from "./doctor/doctor-panel"
import { cn } from "@/lib/utils"

interface MobileAppProps {
  user: any
  profile: any
}

type Panel = "user" | "doc" | "admin"

function getDefaultPanel(role?: string): Panel {
  if (role === "doctor") return "doc"
  if (role === "admin") return "admin"
  return "user"
}

export function MobileApp({ user, profile }: MobileAppProps) {
  const [activeTab, setActiveTab] = useState("home")
  const [showChat, setShowChat] = useState(false)
  const [showVoiceSession, setShowVoiceSession] = useState(false)
  const [voiceInitialMessage, setVoiceInitialMessage] = useState<string | null>(null)
  const [voiceLanguage, setVoiceLanguage] = useState<VoiceLanguage>("ur")
  const [panel, setPanel] = useState<Panel>(() => getDefaultPanel(profile?.role))
  const [consultChatOpen, setConsultChatOpen] = useState(false)

  useEffect(() => {
    setPanel(getDefaultPanel(profile?.role))
  }, [profile?.role])

  const handleOpenChat = () => {
    setShowVoiceSession(false)
    setVoiceInitialMessage(null)
    setShowChat(true)
  }

  const handleOpenVoiceChat = async () => {
    // Prime mic permission while Safari still has the user's tap gesture.
    await requestMicrophoneAccess()
    setShowVoiceSession(true)
  }

  const handleVoiceSessionEnd = (transcript: string, language: VoiceLanguage) => {
    setShowVoiceSession(false)
    setVoiceInitialMessage(transcript.trim() ? transcript : null)
    setVoiceLanguage(language)
    setShowChat(true)
  }

  const handleVoiceSessionCancel = () => {
    setShowVoiceSession(false)
  }

  const handleCloseChat = () => {
    setShowChat(false)
    setVoiceInitialMessage(null)
  }

  const renderContent = () => {
    if (showVoiceSession) {
      return (
        <VoiceListeningScreen
          onEnd={handleVoiceSessionEnd}
          onCancel={handleVoiceSessionCancel}
        />
      )
    }

    if (showChat) {
      return (
        <ChatPage
          onBack={handleCloseChat}
          user={user}
          initialMessage={voiceInitialMessage ?? undefined}
          initialLanguage={voiceLanguage}
        />
      )
    }

    switch (activeTab) {
      case "home":
        return (
          <AppHomePage
            onOpenChat={handleOpenChat}
            onOpenVoiceChat={handleOpenVoiceChat}
            onViewDoctors={() => setActiveTab("doctors")}
            user={user}
            profile={profile}
          />
        )
      case "doctors":
        return (
          <DoctorsPage
            user={user}
            onConsultSubmitted={() => setActiveTab("consults")}
          />
        )
      case "consults":
        return (
          <ConsultsPage
            user={user}
            profile={profile}
            onChatOpenChange={setConsultChatOpen}
          />
        )
      case "profile":
        return <ProfilePage user={user} profile={profile} />
      default:
        return (
          <AppHomePage
            onOpenChat={handleOpenChat}
            onOpenVoiceChat={handleOpenVoiceChat}
            onViewDoctors={() => setActiveTab("doctors")}
            user={user}
            profile={profile}
          />
        )
    }
  }

  return (
    <main className="flex min-h-screen flex-col items-center bg-[#0f1117] px-4 py-6">
      {/* Testing Simulator Bar */}
      <div className="mb-4 flex w-full max-w-[430px] items-center justify-between rounded-2xl bg-[#1c1f2a] px-4 py-3">
        <div>
          <p className="text-[11px] text-gray-400">Testing Simulator</p>
          <p className="text-sm font-bold text-white">
            {panel === "user" ? "User Panel Active" : panel === "doc" ? "Doctor Panel Active" : "Admin Panel Active"}
          </p>
        </div>
        <div className="flex items-center gap-1 rounded-lg bg-[#0f1117] p-1">
          {[
            { key: "user", label: "User" },
            { key: "doc", label: "Doc" },
            { key: "admin", label: "Admin" },
          ].map((p) => (
            <button
              key={p.key}
              onClick={() => setPanel(p.key as Panel)}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-semibold transition-colors",
                panel === p.key ? "bg-primary text-primary-foreground" : "text-gray-400 hover:text-white",
              )}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Panel content */}
      {panel === "admin" ? (
        <MobileShell activeTab={activeTab} onTabChange={setActiveTab} hideNav>
          <AdminDashboard user={user} profile={profile} />
        </MobileShell>
      ) : panel === "doc" ? (
        <DoctorPanel user={user} profile={profile} />
      ) : (
        <MobileShell
          activeTab={activeTab}
          onTabChange={setActiveTab}
          hideNav={showChat || showVoiceSession || consultChatOpen}
        >
          {renderContent()}
        </MobileShell>
      )}
    </main>
  )
}
