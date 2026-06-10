import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function GET() {
  try {
    const supabase = await createClient()
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { data, error } = await supabase
      .from("consultations")
      .select("*")
      .eq("farmer_id", user.id)
      .order("created_at", { ascending: false })

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    const rows = data || []
    const doctorIds = [...new Set(rows.map((row) => row.doctor_id).filter(Boolean))] as string[]

    let doctorMap: Record<string, { id: string; full_name?: string; email?: string }> = {}
    if (doctorIds.length > 0) {
      const { data: doctors } = await supabase
        .from("profiles")
        .select("id, full_name, email")
        .in("id", doctorIds)

      doctorMap = Object.fromEntries((doctors || []).map((d) => [d.id, d]))
    }

    const consultations = rows.map((row) => ({
      ...row,
      doctor: row.doctor_id ? doctorMap[row.doctor_id] ?? null : null,
    }))

    return NextResponse.json({ consultations })
  } catch (error) {
    console.error("GET /api/consultations:", error)
    return NextResponse.json({ error: "Failed to load consultations" }, { status: 500 })
  }
}
