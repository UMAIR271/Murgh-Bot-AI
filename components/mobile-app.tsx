"use client"

import { useState, useEffect } from "react"
import { PanelContext, type Panel } from "./panel-context"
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

interface MobileAppProps {
  user: any
  profile: any
}

function getPanelForRole(role?: string): Panel {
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
  const [consultChatOpen, setConsultChatOpen] = useState(false)
  const [panel, setPanel] = useState<Panel>(() => getPanelForRole(profile?.role))

  useEffect(() => {
    setPanel(getPanelForRole(profile?.role))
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
    <PanelContext.Provider value={{ panel, setPanel }}>
      <main className="flex h-dvh flex-col items-center overflow-hidden bg-background">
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
    </PanelContext.Provider>
  )
}
