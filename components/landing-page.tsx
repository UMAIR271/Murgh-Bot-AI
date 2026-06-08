"use client"

import { useState } from "react"
import Link from "next/link"
import { Bird, MessageSquare, Mic, Users, ChevronRight, Shield, Clock, Globe } from "lucide-react"
import { AuthModal } from "./auth-modal"

export function LandingPage() {
  const [showAuthModal, setShowAuthModal] = useState(false)
  const [authMode, setAuthMode] = useState<"login" | "signup">("login")

  const openLogin = () => {
    setAuthMode("login")
    setShowAuthModal(true)
  }

  const openSignup = () => {
    setAuthMode("signup")
    setShowAuthModal(true)
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary">
              <Bird className="h-6 w-6 text-primary-foreground" />
            </div>
            <span className="text-xl font-bold text-foreground">Murgh Bot</span>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={openLogin}
              className="rounded-lg px-4 py-2 text-sm font-medium text-foreground hover:bg-muted"
            >
              Login
            </button>
            <button
              onClick={openSignup}
              className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              Get Started
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden py-20 md:py-32">
        <div className="mx-auto max-w-6xl px-4">
          <div className="text-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-2 text-sm text-primary">
              <Globe className="h-4 w-4" />
              Available in English, Urdu & Punjabi
            </div>
            <h1 className="mb-6 text-4xl font-bold tracking-tight text-foreground md:text-6xl">
              AI-Powered Poultry
              <span className="block text-primary">Health Assistant</span>
            </h1>
            <p className="mx-auto mb-8 max-w-2xl text-lg text-muted-foreground">
              Get instant disease diagnostics, connect with veterinary experts, and manage your poultry farm with AI assistance in your local language.
            </p>
            <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
              <button
                onClick={openSignup}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-8 py-4 text-lg font-semibold text-primary-foreground hover:bg-primary/90 sm:w-auto"
              >
                Start Free Trial
                <ChevronRight className="h-5 w-5" />
              </button>
              <button
                onClick={openLogin}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-background px-8 py-4 text-lg font-semibold text-foreground hover:bg-muted sm:w-auto"
              >
                Login to Dashboard
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="border-t border-border bg-muted/50 py-20">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="mb-12 text-center text-3xl font-bold text-foreground">
            Everything You Need for Poultry Care
          </h2>
          <div className="grid gap-8 md:grid-cols-3">
            <FeatureCard
              icon={<MessageSquare className="h-8 w-8" />}
              title="AI Disease Diagnostics"
              description="Describe symptoms in your language and get instant AI-powered diagnosis with treatment recommendations."
            />
            <FeatureCard
              icon={<Mic className="h-8 w-8" />}
              title="Voice Interaction"
              description="Speak naturally in Urdu, Punjabi, or English. Our AI understands and responds in your preferred language."
            />
            <FeatureCard
              icon={<Users className="h-8 w-8" />}
              title="Expert Consultation"
              description="Connect with verified veterinary doctors for professional advice via WhatsApp or in-app chat."
            />
            <FeatureCard
              icon={<Shield className="h-8 w-8" />}
              title="Vaccination Reminders"
              description="Never miss a vaccination. Get timely reminders and track your flock's health history."
            />
            <FeatureCard
              icon={<Clock className="h-8 w-8" />}
              title="24/7 Availability"
              description="Get help anytime, anywhere. Our AI assistant is available round the clock for emergencies."
            />
            <FeatureCard
              icon={<Bird className="h-8 w-8" />}
              title="Farm Management"
              description="Track mortality, feed consumption, weight gain, and egg production all in one place."
            />
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20">
        <div className="mx-auto max-w-4xl px-4 text-center">
          <h2 className="mb-4 text-3xl font-bold text-foreground">
            Ready to Transform Your Poultry Farm?
          </h2>
          <p className="mb-8 text-lg text-muted-foreground">
            Join thousands of farmers who trust Murgh Bot for their poultry health needs.
          </p>
          <button
            onClick={openSignup}
            className="rounded-xl bg-primary px-8 py-4 text-lg font-semibold text-primary-foreground hover:bg-primary/90"
          >
            Get Started for Free
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border bg-muted/50 py-8">
        <div className="mx-auto max-w-6xl px-4 text-center text-sm text-muted-foreground">
          <p>&copy; 2024 Murgh Bot. All rights reserved.</p>
        </div>
      </footer>

      {/* Auth Modal */}
      {showAuthModal && (
        <AuthModal
          mode={authMode}
          onClose={() => setShowAuthModal(false)}
          onSwitchMode={() => setAuthMode(authMode === "login" ? "signup" : "login")}
        />
      )}
    </div>
  )
}

function FeatureCard({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-6">
      <div className="mb-4 inline-flex rounded-xl bg-primary/10 p-3 text-primary">
        {icon}
      </div>
      <h3 className="mb-2 text-xl font-semibold text-card-foreground">{title}</h3>
      <p className="text-muted-foreground">{description}</p>
    </div>
  )
}
