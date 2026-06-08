"use client"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { LandingPage } from "@/components/landing-page"
import { MobileApp } from "@/components/mobile-app"

const AUTH_TIMEOUT_MS = 4000

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | null> {
  return Promise.race([
    promise,
    new Promise<null>((resolve) => setTimeout(() => resolve(null), ms)),
  ])
}

export default function Page() {
  const [user, setUser] = useState<any>(null)
  const [profile, setProfile] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const supabase = createClient()
    let cancelled = false

    async function loadUserAndProfile() {
      try {
        const sessionResult = await withTimeout(
          supabase.auth.getSession(),
          AUTH_TIMEOUT_MS,
        )

        if (cancelled) return

        const session = sessionResult?.data?.session ?? null

        if (session?.user) {
          setUser(session.user)
          setLoading(false)

          const { data: profileData } = await supabase
            .from("profiles")
            .select("*")
            .eq("id", session.user.id)
            .single()

          if (!cancelled) setProfile(profileData)
          return
        }
      } catch (error) {
        console.error("Failed to load session:", error)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadUserAndProfile()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (cancelled) return

      setUser(session?.user ?? null)
      if (session?.user) {
        const { data: profileData } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", session.user.id)
          .single()
        if (!cancelled) setProfile(profileData)
      } else {
        setProfile(null)
      }
    })

    return () => {
      cancelled = true
      subscription.unsubscribe()
    }
  }, [])

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="text-muted-foreground">Loading Murgh Bot...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return <LandingPage />
  }

  return <MobileApp user={user} profile={profile} />
}
