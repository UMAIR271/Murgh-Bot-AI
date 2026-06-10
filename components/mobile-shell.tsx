"use client"

import { Home, Users, FileText, User } from "lucide-react"
import { cn } from "@/lib/utils"

interface MobileShellProps {
  children: React.ReactNode
  activeTab: string
  onTabChange: (tab: string) => void
  hideNav?: boolean
}

export function MobileShell({ children, activeTab, onTabChange, hideNav = false }: MobileShellProps) {
  return (
    <div className="relative mx-auto flex h-dvh w-full max-w-[430px] flex-col overflow-hidden bg-white shadow-xl">
      {/* Content Area */}
      <div
        id="mobile-app-screen"
        className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-white"
      >
        {children}
      </div>

      {/* Bottom Navigation */}
      {!hideNav && (
        <div className="shrink-0 border-t border-border bg-white pb-[max(env(safe-area-inset-bottom),0.5rem)] pt-2 shadow-[0_-4px_20px_rgba(0,0,0,0.05)]">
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
        </div>
      )}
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
