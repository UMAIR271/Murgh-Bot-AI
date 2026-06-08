export interface DoctorConsultation {
  id: string
  title: string
  symptoms?: string
  status: string
  bird_type?: string
  total_birds?: number
  created_at: string
  farmer?: { id?: string; full_name?: string } | null
  farm_name?: string
  location?: string
  urgent?: boolean
  doctor_id?: string | null
}

export type RequestFilter = "all" | "new" | "urgent"

export function getFarmerName(c: DoctorConsultation) {
  return c.farmer?.full_name || "Malik Ahmed"
}

export function getFarmName(c: DoctorConsultation) {
  return c.farm_name || "Al-Noor Poultry Farm"
}

export function getLocation(c: DoctorConsultation) {
  return c.location || "Gujranwala, Punjab"
}

export function isUrgent(c: Pick<DoctorConsultation, "symptoms" | "title" | "urgent">) {
  if (c.urgent) return true
  return (
    c.symptoms?.toLowerCase().includes("urgent") ||
    c.title?.toLowerCase().includes("urgent") ||
    false
  )
}

export function formatConsultDate(date: string) {
  return new Date(date).toLocaleString([], {
    month: "numeric",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  })
}

export function getStatusBadge(status: string) {
  if (status === "pending") return { label: "PENDING", className: "bg-amber-100 text-amber-700" }
  if (["accepted", "replied"].includes(status))
    return { label: "ACTIVE", className: "bg-green-100 text-green-700" }
  if (status === "rejected") return { label: "DECLINED", className: "bg-red-100 text-red-700" }
  return { label: status.toUpperCase(), className: "bg-muted text-muted-foreground" }
}
