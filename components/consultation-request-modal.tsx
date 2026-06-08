"use client"

import { useState, useEffect } from "react"
import { createPortal } from "react-dom"
import { Send } from "lucide-react"
import { cn } from "@/lib/utils"
import { createClient } from "@/lib/supabase/client"

export type ConsultDoctor = {
  id: string
  name: string
  fee: number
}

type Urgency = "normal" | "urgent"

interface ConsultationRequestModalProps {
  doctor: ConsultDoctor
  user?: { id: string } | null
  onClose: () => void
  onSuccess?: () => void
}

export function ConsultationRequestModal({
  doctor,
  user,
  onClose,
  onSuccess,
}: ConsultationRequestModalProps) {
  const [title, setTitle] = useState("")
  const [symptoms, setSymptoms] = useState("")
  const [urgency, setUrgency] = useState<Urgency>("normal")
  const [loading, setLoading] = useState(false)
  const [portalTarget, setPortalTarget] = useState<HTMLElement | null>(null)

  useEffect(() => {
    setPortalTarget(document.getElementById("mobile-app-screen"))
  }, [])

  const fee = urgency === "urgent" ? doctor.fee + 200 : doctor.fee

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim() || !symptoms.trim()) return

    setLoading(true)

    const urgencyNote =
      urgency === "urgent" ? "[URGENT ALERT]\n\n" : ""
    const doctorNote = `Requested doctor: ${doctor.name}\n\n`

    if (user?.id) {
      const supabase = createClient()
      const isUuid =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
          doctor.id,
        )

      const { error } = await supabase.from("consultations").insert({
        farmer_id: user.id,
        doctor_id: isUuid ? doctor.id : null,
        title: title.trim(),
        symptoms: `${urgencyNote}${doctorNote}${symptoms.trim()}`,
        status: "pending",
        bird_type: "broiler",
      })

      if (error) {
        alert("Failed to send consultation request: " + error.message)
        setLoading(false)
        return
      }
    }

    setLoading(false)
    onSuccess?.()
    onClose()
  }

  const modal = (
    <div
      className="absolute inset-0 z-[100] flex flex-col justify-end bg-black/40 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="consultation-request-title"
    >
      <div
        className="relative z-[101] max-h-[85%] w-full shrink-0 overflow-y-auto rounded-t-3xl bg-white px-5 pb-8 pt-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="mb-5 flex items-start justify-between gap-3">
          <div>
            <h3 id="consultation-request-title" className="text-xl font-bold text-foreground">Consultation Request</h3>
            <p className="mt-0.5 text-sm text-muted-foreground">To: {doctor.name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-full bg-muted px-4 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted/80"
          >
            Cancel
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="mb-2 block text-sm font-bold text-foreground">
              Issue Title (e.g. Coughing Chicks)
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              placeholder="Summarize the main problem..."
              className="w-full rounded-2xl border-0 bg-muted px-4 py-3.5 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-primary/30"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-bold text-foreground">
              Detailed Symptoms &amp; Description
            </label>
            <textarea
              value={symptoms}
              onChange={(e) => setSymptoms(e.target.value)}
              required
              rows={4}
              placeholder="Explain droppings color, bird behavior, mortality, etc..."
              className="w-full resize-y rounded-2xl border-0 bg-muted px-4 py-3.5 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-primary/30"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-bold text-foreground">Urgency Level</label>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setUrgency("normal")}
                className={cn(
                  "flex-1 rounded-2xl border-2 px-3 py-3 text-sm font-semibold transition-colors",
                  urgency === "normal"
                    ? "border-primary bg-primary/5 text-primary"
                    : "border-border bg-white text-muted-foreground",
                )}
              >
                Normal (Rs. {doctor.fee})
              </button>
              <button
                type="button"
                onClick={() => setUrgency("urgent")}
                className={cn(
                  "flex-1 rounded-2xl border-2 px-3 py-3 text-sm font-semibold transition-colors",
                  urgency === "urgent"
                    ? "border-primary bg-primary/5 text-primary"
                    : "border-border bg-white text-muted-foreground",
                )}
              >
                🚨 Urgent Alert
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || !title.trim() || !symptoms.trim()}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-primary py-4 text-base font-bold text-primary-foreground shadow-md transition-transform active:scale-[0.98] disabled:opacity-50"
          >
            <Send className="h-5 w-5" />
            {loading ? "Sending..." : "Send Consultation Request"}
          </button>

          {urgency === "urgent" && (
            <p className="text-center text-xs text-muted-foreground">
              Urgent consultations are billed at Rs. {fee}
            </p>
          )}
        </form>
      </div>
    </div>
  )

  if (portalTarget) {
    return createPortal(modal, portalTarget)
  }

  return modal
}
