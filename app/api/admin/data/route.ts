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

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single()

    if (profileError) {
      return NextResponse.json({ error: profileError.message }, { status: 500 })
    }

    if (profile?.role !== "admin") {
      return NextResponse.json(
        { error: "Admin access denied. Set role = admin in Supabase profiles table." },
        { status: 403 },
      )
    }

    const [profilesRes, doctorsRes, consultsRes] = await Promise.all([
      supabase.from("profiles").select("*").order("created_at", { ascending: false }),
      supabase
        .from("profiles")
        .select("*, doctor_profiles(*)")
        .eq("role", "doctor")
        .order("created_at", { ascending: false }),
      supabase
        .from("consultations")
        .select("id", { count: "exact", head: true })
        .in("status", ["pending", "accepted", "replied"]),
    ])

    const queryError =
      profilesRes.error?.message || doctorsRes.error?.message || consultsRes.error?.message

    if (queryError) {
      return NextResponse.json({ error: queryError }, { status: 500 })
    }

    return NextResponse.json({
      users: profilesRes.data || [],
      doctors: doctorsRes.data || [],
      activeConsults: consultsRes.count || 0,
    })
  } catch (error) {
    console.error("GET /api/admin/data:", error)
    return NextResponse.json({ error: "Failed to load admin data" }, { status: 500 })
  }
}
