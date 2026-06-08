"use client"

import { Mic, MessageSquare, ArrowRight, Shield } from "lucide-react"
import { Header } from "./header"

interface HomePageProps {
  onOpenChat: () => void
  onOpenVoiceChat: () => void
}

export function HomePage({ onOpenChat, onOpenVoiceChat }: HomePageProps) {
  return (
    <div className="flex flex-col">
      <Header />

      {/* Greeting */}
      <div className="px-4 py-2">
        <h2 className="text-2xl font-bold text-foreground">Assalam o Alaikum,</h2>
        <p className="text-muted-foreground">Ask Murgh Bot about your poultry issue</p>
      </div>

      {/* Main Action Card */}
      <div className="mx-4 my-4 overflow-hidden rounded-3xl bg-primary p-6">
        <div className="flex items-start gap-3">
          <span className="text-3xl">🐔</span>
          <div>
            <h3 className="text-lg font-bold text-primary-foreground">
              How can I help your flock today?
            </h3>
            <p className="text-sm text-primary-foreground/80">
              Speak or type in English, Urdu, or Punjabi
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-6 flex gap-4">
          <button
            onClick={onOpenVoiceChat}
            className="flex flex-1 flex-col items-center gap-2"
          >
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white">
              <Mic className="h-7 w-7 text-primary" />
            </div>
            <span className="text-sm font-semibold text-primary-foreground">TAP TO SPEAK</span>
            <span className="text-xs text-primary-foreground/70">(بولیں)</span>
          </button>
          <button
            onClick={onOpenChat}
            className="flex flex-1 flex-col items-center gap-2"
          >
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white">
              <MessageSquare className="h-7 w-7 text-primary" />
            </div>
            <span className="text-sm font-semibold text-primary-foreground">TAP TO CHAT</span>
            <span className="text-xs text-primary-foreground/70">(بات چیت)</span>
          </button>
        </div>

        {/* Sound Wave Animation */}
        <div className="mt-4 flex items-center justify-center gap-1">
          <div className="h-3 w-1 animate-pulse rounded-full bg-primary-foreground/50" />
          <div className="h-5 w-1 animate-pulse rounded-full bg-primary-foreground/50 delay-75" />
          <div className="h-7 w-1 animate-pulse rounded-full bg-primary-foreground/50 delay-100" />
          <div className="h-5 w-1 animate-pulse rounded-full bg-primary-foreground/50 delay-150" />
          <div className="h-3 w-1 animate-pulse rounded-full bg-primary-foreground/50 delay-200" />
        </div>
      </div>

      {/* Expert Help Card */}
      <div className="mx-4 rounded-2xl border border-border bg-card p-4 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
            <Shield className="h-5 w-5 text-primary" />
          </div>
          <div className="flex-1">
            <h4 className="font-semibold text-primary">Need expert help?</h4>
            <p className="mt-1 text-sm text-muted-foreground">
              Talk to verified poultry doctors for trusted advice and prescription treatment.
            </p>
          </div>
        </div>
        <button className="mt-4 flex items-center gap-2 rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground">
          View Doctors
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
