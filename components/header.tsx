"use client"

import { Bell, ChevronDown } from "lucide-react"

interface HeaderProps {
  notificationCount?: number
  role?: string
}

export function Header({ notificationCount = 1, role = "FARMER" }: HeaderProps) {
  return (
    <div className="flex items-center justify-between border-b border-border/60 px-4 py-3">
      <div className="flex items-center gap-2">
        <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-lg">
          <img src="/murgh-mascot.png" alt="Murgh Bot" className="h-9 w-9 object-contain" />
        </div>
        <span className="text-sm font-extrabold tracking-tight text-primary">
          Murgh<span className="text-foreground">Bot</span>
        </span>
      </div>
      <div className="flex items-center gap-3">
        <button className="flex items-center gap-1 rounded-full bg-primary/10 px-3 py-1.5 text-xs font-bold text-primary">
          {role.toUpperCase()}
          <ChevronDown className="h-3.5 w-3.5" />
        </button>
        <button className="relative" aria-label="Notifications">
          <Bell className="h-6 w-6 text-foreground" />
          {notificationCount > 0 && (
            <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
              {notificationCount}
            </span>
          )}
        </button>
      </div>
    </div>
  )
}
