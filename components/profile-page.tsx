"use client"

import { useState } from "react"
import { 
  User, 
  Building2, 
  MapPin, 
  Phone, 
  Bell, 
  Globe, 
  Shield, 
  HelpCircle, 
  LogOut,
  ChevronRight
} from "lucide-react"
import { Header } from "./header"
import { createClient } from "@/lib/supabase/client"

interface ProfilePageProps {
  user?: any
  profile?: any
}

const menuItems = [
  { icon: User, label: "Personal Information", description: "Name, contact details" },
  { icon: Building2, label: "Farm Details", description: "Farm name, flock size, location" },
  { icon: MapPin, label: "Location Settings", description: "City, region preferences" },
  { icon: Phone, label: "Emergency Contacts", description: "Vet contacts, helplines" },
]

const settingsItems = [
  { icon: Bell, label: "Notifications", value: "On" },
  { icon: Globe, label: "Language", value: "English" },
  { icon: Shield, label: "Privacy & Security" },
  { icon: HelpCircle, label: "Help & Support" },
]

export function ProfilePage({ user, profile }: ProfilePageProps) {
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false)

  const handleLogout = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    window.location.reload()
  }

  const displayName = profile?.full_name || user?.email?.split("@")[0] || "Farmer"
  const initials = displayName.charAt(0).toUpperCase()

  return (
    <div className="flex flex-col pb-20">
      <Header />

      {/* Profile Header */}
      <div className="flex flex-col items-center px-4 py-6">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-primary text-2xl font-bold text-primary-foreground">
          {initials}
        </div>
        <h2 className="mt-3 text-xl font-bold text-foreground">{displayName}</h2>
        <p className="text-sm text-muted-foreground">{user?.email}</p>
        <div className="mt-2 flex items-center gap-2">
          <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary capitalize">
            {profile?.role || "farmer"}
          </span>
          <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
            {profile?.language === "ur" ? "اردو" : profile?.language === "pn" ? "پنجابی" : "English"}
          </span>
        </div>
        <button className="mt-3 rounded-full border border-primary px-6 py-2 text-sm font-semibold text-primary">
          Edit Profile
        </button>
      </div>

      {/* Account Section */}
      <div className="px-4">
        <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Account
        </h3>
        <div className="space-y-1 rounded-2xl border border-border bg-card">
          {menuItems.map((item, index) => (
            <button
              key={item.label}
              className={`flex w-full items-center gap-4 px-4 py-3 ${
                index !== menuItems.length - 1 ? "border-b border-border" : ""
              }`}
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                <item.icon className="h-5 w-5 text-primary" />
              </div>
              <div className="flex-1 text-left">
                <p className="font-medium text-foreground">{item.label}</p>
                <p className="text-xs text-muted-foreground">{item.description}</p>
              </div>
              <ChevronRight className="h-5 w-5 text-muted-foreground" />
            </button>
          ))}
        </div>
      </div>

      {/* Settings Section */}
      <div className="mt-6 px-4">
        <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Settings
        </h3>
        <div className="space-y-1 rounded-2xl border border-border bg-card">
          {settingsItems.map((item, index) => (
            <button
              key={item.label}
              className={`flex w-full items-center gap-4 px-4 py-3 ${
                index !== settingsItems.length - 1 ? "border-b border-border" : ""
              }`}
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
                <item.icon className="h-5 w-5 text-muted-foreground" />
              </div>
              <div className="flex-1 text-left">
                <p className="font-medium text-foreground">{item.label}</p>
              </div>
              {item.value ? (
                <span className="text-sm text-muted-foreground">{item.value}</span>
              ) : (
                <ChevronRight className="h-5 w-5 text-muted-foreground" />
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Logout */}
      <div className="mt-6 px-4">
        <button 
          onClick={() => setShowLogoutConfirm(true)}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-destructive py-3 text-destructive"
        >
          <LogOut className="h-5 w-5" />
          <span className="font-semibold">Log Out</span>
        </button>
      </div>

      {/* Logout Confirmation */}
      {showLogoutConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-card p-6 text-center">
            <h3 className="text-lg font-bold text-card-foreground">Log Out?</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Are you sure you want to log out of Murgh Bot?
            </p>
            <div className="mt-6 flex gap-3">
              <button
                onClick={() => setShowLogoutConfirm(false)}
                className="flex-1 rounded-lg border border-border py-2 font-semibold text-foreground"
              >
                Cancel
              </button>
              <button
                onClick={handleLogout}
                className="flex-1 rounded-lg bg-destructive py-2 font-semibold text-destructive-foreground"
              >
                Log Out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
