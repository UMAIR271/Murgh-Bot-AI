"use client"

import { LayoutGrid, Inbox, MessageSquare, Settings } from "lucide-react"
import { cn } from "@/lib/utils"

export type DoctorTab = "dashboard" | "requests" | "chats" | "settings"

interface DoctorShellProps {
  children: React.ReactNode
  activeTab: DoctorTab
  onTabChange: (tab: DoctorTab) => void
  hideNav?: boolean
}

export function DoctorShell({
  children,
  activeTab,
  onTabChange,
  hideNav = false,
}: DoctorShellProps) {
  return (
    <div className="relative mx-auto w-full max-w-[420px]">
      <div className="relative flex h-[min(88dvh,860px)] min-h-[560px] flex-col overflow-hidden rounded-[3rem] border-8 border-gray-900 bg-white shadow-2xl">
        <div
          id="mobile-app-screen"
          className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-white"
        >
          {children}
        </div>

        {!hideNav && (
          <div className="shrink-0 border-t border-border bg-white pb-6 pt-2 shadow-[0_-4px_20px_rgba(0,0,0,0.05)]">
            <div className="flex items-center justify-around">
              <NavItem
                icon={<LayoutGrid className="h-5 w-5" />}
                label="Dashboard"
                isActive={activeTab === "dashboard"}
                onClick={() => onTabChange("dashboard")}
              />
              <NavItem
                icon={<Inbox className="h-5 w-5" />}
                label="Requests"
                isActive={activeTab === "requests"}
                onClick={() => onTabChange("requests")}
              />
              <NavItem
                icon={<MessageSquare className="h-5 w-5" />}
                label="Chats"
                isActive={activeTab === "chats"}
                onClick={() => onTabChange("chats")}
              />
              <NavItem
                icon={<Settings className="h-5 w-5" />}
                label="Settings"
                isActive={activeTab === "settings"}
                onClick={() => onTabChange("settings")}
              />
            </div>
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
      type="button"
      onClick={onClick}
      className={cn(
        "flex flex-col items-center gap-1 px-3 py-1 transition-colors",
        isActive ? "text-primary" : "text-muted-foreground",
      )}
    >
      {icon}
      <span className="text-[10px] font-semibold">{label}</span>
    </button>
  )
}
