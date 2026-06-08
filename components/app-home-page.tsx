"use client"

import { useState } from "react"
import { Mic, MessageSquare, ShieldCheck, ArrowRight, Bird } from "lucide-react"
import { Header } from "./header"
import { FarmManagerModal } from "./farm-manager-modal"

interface AppHomePageProps {
  onOpenChat: () => void
  onOpenVoiceChat: () => void
  onViewDoctors: () => void
  user: any
  profile: any
}

export function AppHomePage({ onOpenChat, onOpenVoiceChat, onViewDoctors, user, profile }: AppHomePageProps) {
  const [showFarmManager, setShowFarmManager] = useState(false)
  const role = profile?.role ? profile.role : "farmer"

  return (
    <div className="flex h-full flex-col bg-card">
      <Header role={role} />

      <div className="flex-1 overflow-y-auto px-4 pb-6 pt-4">
        {/* Greeting */}
        <div className="mb-5">
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground">Assalam o Alaikum,</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">Ask Murgh Bot about your poultry issue</p>
        </div>

        {/* Main AI Card */}
        <div className="relative mb-4 overflow-hidden rounded-3xl bg-primary p-5 text-primary-foreground shadow-lg shadow-primary/20">
          {/* Decorative circle */}
          <div className="pointer-events-none absolute -bottom-10 -right-8 h-40 w-40 rounded-full bg-white/10" />

          <div className="relative mb-5 flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white">
              <img src="/murgh-mascot.png" alt="Murgh Bot" className="h-11 w-11 object-contain" />
            </div>
            <div>
              <h2 className="text-lg font-bold leading-tight text-balance">How can I help your flock today?</h2>
              <p className="mt-0.5 text-xs text-primary-foreground/85">Speak or type in English, Urdu, or Punjabi</p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="relative flex items-start justify-around gap-4">
            <button onClick={onOpenVoiceChat} className="flex flex-1 flex-col items-center gap-2">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white shadow-md transition-transform active:scale-95">
                <Mic className="h-7 w-7 text-primary" />
              </div>
              <span className="text-xs font-bold tracking-wide text-primary-foreground">TAP TO SPEAK</span>
              <span className="-mt-1 text-[11px] text-primary-foreground/80">(بولیں)</span>
            </button>

            <button onClick={onOpenChat} className="flex flex-1 flex-col items-center gap-2">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white/25 backdrop-blur-sm transition-transform active:scale-95">
                <MessageSquare className="h-7 w-7 text-white" />
              </div>
              <span className="text-xs font-bold tracking-wide text-primary-foreground">TAP TO CHAT</span>
              <span className="-mt-1 text-[11px] text-primary-foreground/80">(بات کریں)</span>
            </button>
          </div>

          {/* Sound wave */}
          <div className="relative mt-5 flex items-end justify-center gap-1">
            {[8, 14, 6, 18, 10, 22, 9, 14, 7].map((h, i) => (
              <span
                key={i}
                className="w-1 rounded-full bg-white/40"
                style={{ height: `${h}px` }}
              />
            ))}
          </div>
        </div>

        {/* Expert Help Card */}
        <div className="rounded-3xl bg-primary/5 p-4">
          <div className="flex gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-card shadow-sm">
              <ShieldCheck className="h-5 w-5 text-primary" />
            </div>
            <div className="flex-1">
              <h3 className="text-sm font-bold text-foreground">Need expert help?</h3>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                Talk to verified poultry doctors for trusted advice and prescription treatment.
              </p>
              <button
                onClick={onViewDoctors}
                className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-bold text-primary-foreground transition-transform active:scale-95"
              >
                View Doctors
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Manage Farm link */}
        <button
          onClick={() => setShowFarmManager(true)}
          className="mt-4 flex w-full items-center justify-between rounded-3xl border border-border bg-card p-4 text-left transition-colors active:bg-muted"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-muted">
              <Bird className="h-5 w-5 text-foreground" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-foreground">My Farm</h3>
              <p className="text-xs text-muted-foreground">Track flocks, mortality &amp; vaccines</p>
            </div>
          </div>
          <ArrowRight className="h-5 w-5 text-muted-foreground" />
        </button>
      </div>

      {showFarmManager && (
        <FarmManagerModal onClose={() => setShowFarmManager(false)} user={user} onUpdate={() => {}} />
      )}
    </div>
  )
}
