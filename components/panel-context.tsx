"use client"

import { createContext, useContext } from "react"

export type Panel = "user" | "doc" | "admin"

export const PANEL_OPTIONS: { key: Panel; label: string }[] = [
  { key: "user", label: "FARMER" },
  { key: "doc", label: "DOCTOR" },
  { key: "admin", label: "ADMIN" },
]

export function panelLabel(panel: Panel): string {
  return PANEL_OPTIONS.find((p) => p.key === panel)?.label ?? "FARMER"
}

interface PanelContextValue {
  panel: Panel
  setPanel: (panel: Panel) => void
}

export const PanelContext = createContext<PanelContextValue | null>(null)

export function usePanel() {
  return useContext(PanelContext)
}
