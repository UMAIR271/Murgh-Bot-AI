"use client"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { AdminDashboard } from "@/components/admin-dashboard"

export default function AdminPage() {
  const [user, setUser] = useState<any>(null)
  const [profile, setProfile] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [unauthorized, setUnauthorized] = useState(false)

  useEffect(() => {
    const supabase = createClient()

    async function loadUserAndProfile() {
      const { data: { session } } = await supabase.auth.getSession()
      
      if (!session?.user) {
        window.location.href = "/"
        return
      }

      setUser(session.user)
      
      // Load profile
      const { data: profileData } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", session.user.id)
        .single()
      
      if (profileData?.role !== "admin") {
        setUnauthorized(true)
        setLoading(false)
        return
      }

      setProfile(profileData)
      setLoading(false)
    }

    loadUserAndProfile()
  }, [])

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="text-muted-foreground">Loading Admin Panel...</p>
        </div>
      </div>
    )
  }

  if (unauthorized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-center">
          <h1 className="mb-2 text-2xl font-bold text-foreground">Access Denied</h1>
          <p className="mb-4 text-muted-foreground">You do not have permission to access this page.</p>
          <a href="/" className="text-primary hover:underline">
            Go back to home
          </a>
        </div>
      </div>
    )
  }

  return <AdminDashboard user={user} profile={profile} />
}
