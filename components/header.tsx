"use client"

import { useState } from "react"
import { Bell, Check, ChevronDown } from "lucide-react"
import { cn } from "@/lib/utils"
import { PANEL_OPTIONS, panelLabel, usePanel } from "./panel-context"

interface HeaderProps {
  notificationCount?: number
  role?: string
}

export function Header({ notificationCount = 1, role = "FARMER" }: HeaderProps) {
  const panelCtx = usePanel()
  const [menuOpen, setMenuOpen] = useState(false)

  const label = panelCtx ? panelLabel(panelCtx.panel) : role.toUpperCase()

  return (
    <div className="relative flex items-center justify-between border-b border-border/60 px-4 py-3">
      <div className="flex items-center gap-2">
        <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-lg">
          <img src="/murgh-mascot.png" alt="Murgh Bot" className="h-9 w-9 object-contain" />
        </div>
        <span className="text-sm font-extrabold tracking-tight text-primary">
          Murgh<span className="text-foreground">Bot</span>
        </span>
      </div>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => panelCtx && setMenuOpen((o) => !o)}
          className="flex items-center gap-1 rounded-full bg-primary/10 px-3 py-1.5 text-xs font-bold text-primary"
        >
          {label}
          <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", menuOpen && "rotate-180")} />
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

      {panelCtx && menuOpen && (
        <>
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setMenuOpen(false)}
            className="fixed inset-0 z-40 cursor-default"
          />
          <div className="absolute right-14 top-full z-50 mt-1 w-40 overflow-hidden rounded-2xl border border-border bg-white shadow-lg">
            {PANEL_OPTIONS.map((option) => {
              const active = panelCtx.panel === option.key
              return (
                <button
                  key={option.key}
                  type="button"
                  onClick={() => {
                    panelCtx.setPanel(option.key)
                    setMenuOpen(false)
                  }}
                  className={cn(
                    "flex w-full items-center justify-between px-4 py-3 text-left text-xs font-bold transition-colors",
                    active ? "bg-primary/10 text-primary" : "text-foreground hover:bg-muted",
                  )}
                >
                  {option.label}
                  {active && <Check className="h-4 w-4" />}
                </button>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}
