"use client"

import { useState, useEffect } from "react"
import { Home, Users, FileText, User } from "lucide-react"
import { cn } from "@/lib/utils"

interface MobileShellProps {
  children: React.ReactNode
  activeTab: string
  onTabChange: (tab: string) => void
  hideNav?: boolean
}

export function MobileShell({ children, activeTab, onTabChange, hideNav = false }: MobileShellProps) {
  const [time, setTime] = useState("00:00")

  useEffect(() => {
    const updateTime = () => {
      setTime(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false }))
    }
    updateTime()
    const interval = setInterval(updateTime, 1000)
    return () => clearInterval(interval)
  }, [])

  return (
    <div className="relative mx-auto w-full max-w-[420px]">
      {/* Phone Frame */}
      <div className="relative flex h-[min(88dvh,860px)] min-h-[560px] flex-col overflow-hidden rounded-[3rem] border-8 border-gray-900 bg-white shadow-2xl">
        {/* Status Bar */}
        <div className="flex shrink-0 items-center justify-between bg-white px-6 py-2">
          <span className="text-sm font-medium text-foreground">
            {time}
          </span>
          <div className="absolute left-1/2 top-2 h-7 w-28 -translate-x-1/2 rounded-full bg-gray-900" />
          <div className="flex items-center gap-1">
            <div className="flex gap-0.5">
              <div className="h-2.5 w-0.5 rounded-full bg-foreground" />
              <div className="h-3 w-0.5 rounded-full bg-foreground" />
              <div className="h-3.5 w-0.5 rounded-full bg-foreground" />
              <div className="h-4 w-0.5 rounded-full bg-foreground" />
            </div>
            <svg className="h-4 w-4 text-foreground" viewBox="0 0 24 24" fill="currentColor">
              <path d="M1 9l2 2c4.97-4.97 13.03-4.97 18 0l2-2C16.93 2.93 7.08 2.93 1 9zm8 8l3 3 3-3c-1.65-1.66-4.34-1.66-6 0zm-4-4l2 2c2.76-2.76 7.24-2.76 10 0l2-2C15.14 9.14 8.87 9.14 5 13z"/>
            </svg>
            <div className="flex h-4 w-6 items-center rounded border border-foreground">
              <div className="ml-0.5 h-2.5 w-4 rounded-sm bg-foreground" />
              <div className="h-1.5 w-0.5 rounded-r bg-foreground" />
            </div>
          </div>
        </div>

        {/* Content Area */}
        <div
          id="mobile-app-screen"
          className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-white"
        >
          {children}
        </div>

        {/* Bottom Navigation */}
        {!hideNav && (
          <div className="shrink-0 bg-white pb-6 pt-2 shadow-[0_-4px_20px_rgba(0,0,0,0.05)]">
          <div className="flex items-center justify-around">
            <NavItem
              icon={<Home className="h-5 w-5" />}
              label="Home"
              isActive={activeTab === "home"}
              onClick={() => onTabChange("home")}
            />
            <NavItem
              icon={<Users className="h-5 w-5" />}
              label="Doctors"
              isActive={activeTab === "doctors"}
              onClick={() => onTabChange("doctors")}
            />
            <NavItem
              icon={<FileText className="h-5 w-5" />}
              label="Consults"
              isActive={activeTab === "consults"}
              onClick={() => onTabChange("consults")}
            />
            <NavItem
              icon={<User className="h-5 w-5" />}
              label="Profile"
              isActive={activeTab === "profile"}
              onClick={() => onTabChange("profile")}
            />
          </div>
          {/* Home Indicator */}
          <div className="mx-auto mt-2 h-1 w-32 rounded-full bg-gray-300" />
        </div>
        )}
      </div>
    </div>
  )
}

function NavItem({
  icon,
  label,
  isActive,
  onClick,
}: {
  icon: React.ReactNode
  label: string
  isActive: boolean
  onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex flex-col items-center gap-1 px-4 py-1 transition-colors",
        isActive ? "text-primary" : "text-muted-foreground"
      )}
    >
      {icon}
      <span className="text-xs font-medium">{label}</span>
    </button>
  )
}
