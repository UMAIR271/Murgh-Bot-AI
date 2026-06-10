"use client"

import { useEffect, useMemo, useState } from "react"
import {
  BookOpen,
  Bot,
  Database,
  DollarSign,
  FileKey,
  LayoutGrid,
  Search,
  Settings,
  ShieldCheck,
  UserCog,
  UserRound,
  Users,
} from "lucide-react"
import { Header } from "./header"
import { createClient } from "@/lib/supabase/client"
import { withQueryTimeout } from "@/lib/fetch-with-timeout"
import { cn } from "@/lib/utils"

type AdminTab = "dashboard" | "users" | "doctors" | "integrations"
type UserFilter = "all" | "pending" | "active" | "blocked"
type DoctorFilter = "all" | "verified" | "pending" | "suspended"

type Profile = {
  id: string
  full_name?: string | null
  email?: string | null
  role?: string | null
  created_at?: string | null
  status?: string | null
  is_blocked?: boolean | null
}

type DoctorProfileRow = {
  user_id?: string | null
  qualification?: string | null
  city?: string | null
  consultation_fee?: number | null
  verified?: boolean | null
  suspended?: boolean | null
}

type DoctorWithProfile = Profile & {
  doctor_profiles?: DoctorProfileRow[] | null
}

interface AdminDashboardProps {
  user: any
  profile: any
}

export function AdminDashboard({ user, profile }: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>("dashboard")
  const [users, setUsers] = useState<Profile[]>([])
  const [doctors, setDoctors] = useState<DoctorWithProfile[]>([])
  const [activeConsults, setActiveConsults] = useState(0)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [userFilter, setUserFilter] = useState<UserFilter>("all")
  const [doctorFilter, setDoctorFilter] = useState<DoctorFilter>("all")
  const [doctorSearch, setDoctorSearch] = useState("")

  useEffect(() => {
    loadAdminData()
  }, [])

  const loadAdminData = async () => {
    setLoading(true)
    setLoadError(null)

    try {
      const res = await withQueryTimeout(fetch("/api/admin/data", { credentials: "include" }))
      const body = (await res.json()) as {
        users?: Profile[]
        doctors?: DoctorWithProfile[]
        activeConsults?: number
        error?: string
      }

      if (!res.ok) {
        setLoadError(
          res.status === 403
            ? body.error || "Admin access denied. Set role = admin in Supabase."
            : body.error || "Could not load admin data. Please try again.",
        )
        return
      }

      setUsers(body.users || [])
      setDoctors(body.doctors || [])
      setActiveConsults(body.activeConsults || 0)
    } catch (err) {
      console.error("Admin load failed:", err)
      setLoadError("Connection timed out. Check Supabase settings and tap Retry.")
    } finally {
      setLoading(false)
    }
  }

  const farmers = useMemo(() => users.filter((u) => u.role === "farmer"), [users])
  const doctorCount = doctors.length
  const verifiedDoctorCount = doctors.filter((d) => d.doctor_profiles?.[0]?.verified).length
  const pendingDoctorCount = doctorCount - verifiedDoctorCount

  const filteredUsers = useMemo(() => {
    return farmers.filter((u) => {
      const isBlocked = Boolean(u.is_blocked || u.status === "blocked")
      const isPending = (u.status || "").toLowerCase() === "pending"
      const isActive = !isBlocked && !isPending

      if (userFilter === "pending") return isPending
      if (userFilter === "active") return isActive
      if (userFilter === "blocked") return isBlocked
      return true
    })
  }, [farmers, userFilter])

  const filteredDoctors = useMemo(() => {
    const q = doctorSearch.trim().toLowerCase()
    return doctors.filter((d) => {
      const dp = d.doctor_profiles?.[0]
      const isVerified = Boolean(dp?.verified)
      const isSuspended = Boolean(dp?.suspended || d.status === "blocked")
      const isPending = !isVerified && !isSuspended

      if (doctorFilter === "verified" && !isVerified) return false
      if (doctorFilter === "pending" && !isPending) return false
      if (doctorFilter === "suspended" && !isSuspended) return false

      if (!q) return true
      const hay = `${d.full_name || ""} ${dp?.qualification || ""} ${dp?.city || ""}`.toLowerCase()
      return hay.includes(q)
    })
  }, [doctorFilter, doctorSearch, doctors])

  const toggleDoctorVerify = async (doctor: DoctorWithProfile) => {
    const currentlyVerified = Boolean(doctor.doctor_profiles?.[0]?.verified)
    const supabase = createClient()
    await supabase
      .from("doctor_profiles")
      .update({ verified: !currentlyVerified })
      .eq("user_id", doctor.id)
    loadAdminData()
  }

  const toggleDoctorSuspend = async (doctor: DoctorWithProfile) => {
    const current = Boolean(doctor.doctor_profiles?.[0]?.suspended)
    const supabase = createClient()
    await supabase.from("doctor_profiles").update({ suspended: !current }).eq("user_id", doctor.id)
    loadAdminData()
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-white">
      <Header role="ADMIN" notificationCount={2} />

      <div className="min-h-0 flex-1 overflow-y-auto pb-3">
        {loading ? (
          <div className="flex flex-col items-center gap-3 px-4 py-10">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            <p className="text-sm text-muted-foreground">Loading admin panel...</p>
          </div>
        ) : loadError ? (
          <div className="px-4 py-10 text-center">
            <p className="text-sm text-red-600">{loadError}</p>
            <button
              type="button"
              onClick={loadAdminData}
              className="mt-3 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
            >
              Retry
            </button>
          </div>
        ) : (
          <>
            {activeTab === "dashboard" && (
              <DashboardTab
                adminName={profile?.full_name || user?.email || "System Admin"}
                totalFarmers={farmers.length}
                totalDoctors={doctorCount}
                activeConsults={activeConsults}
              />
            )}

            {activeTab === "users" && (
              <UsersTab users={filteredUsers} activeFilter={userFilter} onFilterChange={setUserFilter} />
            )}

            {activeTab === "doctors" && (
              <DoctorsTab
                doctors={filteredDoctors}
                activeFilter={doctorFilter}
                onFilterChange={setDoctorFilter}
                doctorSearch={doctorSearch}
                onSearchChange={setDoctorSearch}
                onToggleVerify={toggleDoctorVerify}
                onToggleSuspend={toggleDoctorSuspend}
                totalDoctors={doctorCount}
                totalVerified={verifiedDoctorCount}
                totalPending={pendingDoctorCount}
              />
            )}

            {activeTab === "integrations" && <IntegrationsTab />}
          </>
        )}
      </div>

      <div className="shrink-0 border-t border-border bg-white pb-6 pt-2 shadow-[0_-4px_18px_rgba(0,0,0,0.04)]">
        <div className="flex items-center justify-around">
          <AdminNavItem
            label="Dashboard"
            icon={<LayoutGrid className="h-5 w-5" />}
            active={activeTab === "dashboard"}
            onClick={() => setActiveTab("dashboard")}
          />
          <AdminNavItem
            label="Users"
            icon={<Users className="h-5 w-5" />}
            active={activeTab === "users"}
            onClick={() => setActiveTab("users")}
          />
          <AdminNavItem
            label="Doctors"
            icon={<UserCog className="h-5 w-5" />}
            active={activeTab === "doctors"}
            onClick={() => setActiveTab("doctors")}
          />
          <AdminNavItem
            label="Integrations"
            icon={<Settings className="h-5 w-5" />}
            active={activeTab === "integrations"}
            onClick={() => setActiveTab("integrations")}
          />
        </div>
      </div>
    </div>
  )
}

function DashboardTab({
  adminName,
  totalFarmers,
  totalDoctors,
  activeConsults,
}: {
  adminName: string
  totalFarmers: number
  totalDoctors: number
  activeConsults: number
}) {
  return (
    <div className="px-4 pb-4 pt-4">
      <h1 className="text-2xl font-bold text-foreground">Admin Panel</h1>
      <p className="mt-1 text-sm text-muted-foreground">Welcome, {adminName}</p>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <SummaryCard icon={<Users className="h-5 w-5 text-rose-600" />} label="Total Users" value={`${totalFarmers} Farmers`} />
        <SummaryCard icon={<ShieldCheck className="h-5 w-5 text-amber-600" />} label="Total Doctors" value={`${totalDoctors} Experts`} />
        <SummaryCard icon={<UserRound className="h-5 w-5 text-green-600" />} label="Active Consults" value={`${activeConsults} Cases`} />
        <SummaryCard icon={<DollarSign className="h-5 w-5 text-blue-600" />} label="Platform Rev" value="Rs. 75" valueClass="text-primary" />
      </div>

      <h3 className="mt-6 text-base font-bold text-foreground">Quick Administration Links</h3>
      <div className="mt-3 grid grid-cols-3 gap-3">
        {[
          { label: "Users", icon: Users },
          { label: "Doctors", icon: UserCog },
          { label: "API Keys", icon: FileKey },
          { label: "Voice Tools", icon: Bot },
          { label: "Articles", icon: BookOpen },
          { label: "Settings", icon: Settings },
        ].map((item) => (
          <button
            type="button"
            key={item.label}
            className="rounded-2xl border border-border bg-white px-2 py-5 text-center shadow-sm"
          >
            <item.icon className="mx-auto h-5 w-5 text-muted-foreground" />
            <p className="mt-2 text-sm font-semibold text-foreground">{item.label}</p>
          </button>
        ))}
      </div>
    </div>
  )
}

function UsersTab({
  users,
  activeFilter,
  onFilterChange,
}: {
  users: Profile[]
  activeFilter: UserFilter
  onFilterChange: (f: UserFilter) => void
}) {
  const pending = users.filter((u) => (u.status || "").toLowerCase() === "pending").length
  const blocked = users.filter((u) => Boolean(u.is_blocked || u.status === "blocked")).length
  const active = Math.max(users.length - pending - blocked, 0)

  return (
    <div className="px-4 pb-4 pt-4">
      <h1 className="text-2xl font-bold text-foreground">Manage Users</h1>
      <p className="mt-1 text-sm text-muted-foreground">Review and control farmer accounts</p>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <SummaryBadge title="TOTAL FARMERS" value={String(users.length)} />
        <SummaryBadge title="PENDING" value={String(pending)} tone="amber" />
        <SummaryBadge title="ACTIVE" value={String(active)} tone="green" />
        <SummaryBadge title="BLOCKED" value={String(blocked)} tone="red" />
      </div>

      <div className="mt-4 flex gap-2 overflow-x-auto">
        {[
          { key: "all", label: "ALL FARMERS" },
          { key: "pending", label: "PENDING" },
          { key: "active", label: "ACTIVE" },
          { key: "blocked", label: "BLOCKED" },
        ].map((tab) => (
          <FilterChip
            key={tab.key}
            active={activeFilter === tab.key}
            onClick={() => onFilterChange(tab.key as UserFilter)}
            label={tab.label}
          />
        ))}
      </div>

      <div className="mt-4 space-y-3">
        {users.length === 0 ? (
          <EmptyState label="No users found for this filter." />
        ) : (
          users.map((u) => {
            const blockedUser = Boolean(u.is_blocked || u.status === "blocked")
            const pendingUser = (u.status || "").toLowerCase() === "pending"
            const badge = blockedUser
              ? { text: "BLOCKED", cls: "bg-red-100 text-red-700" }
              : pendingUser
                ? { text: "PENDING", cls: "bg-amber-100 text-amber-700" }
                : { text: "ACTIVE", cls: "bg-green-100 text-green-700" }

            return (
              <div key={u.id} className="rounded-2xl border border-border bg-white p-4 shadow-sm">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-base font-bold text-foreground">{u.full_name || "Unnamed Farmer"}</p>
                    <p className="truncate text-sm text-muted-foreground">{u.email || "-"}</p>
                  </div>
                  <span className={cn("rounded px-2 py-1 text-xs font-bold", badge.cls)}>{badge.text}</span>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  Joined: {new Date(u.created_at || Date.now()).toLocaleDateString()}
                </p>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}

function DoctorsTab({
  doctors,
  activeFilter,
  onFilterChange,
  doctorSearch,
  onSearchChange,
  onToggleVerify,
  onToggleSuspend,
  totalDoctors,
  totalVerified,
  totalPending,
}: {
  doctors: DoctorWithProfile[]
  activeFilter: DoctorFilter
  onFilterChange: (f: DoctorFilter) => void
  doctorSearch: string
  onSearchChange: (v: string) => void
  onToggleVerify: (d: DoctorWithProfile) => void
  onToggleSuspend: (d: DoctorWithProfile) => void
  totalDoctors: number
  totalVerified: number
  totalPending: number
}) {
  return (
    <div className="px-4 pb-4 pt-4">
      <h1 className="text-2xl font-bold text-foreground">Manage Doctors</h1>
      <p className="mt-1 text-sm text-muted-foreground">Approve and verify expert specialists</p>

      <div className="mt-4 grid grid-cols-3 gap-2">
        <SummaryBadge title="TOTAL DOCTORS" value={`${totalDoctors} Experts`} compact />
        <SummaryBadge title="VERIFIED" value={`${totalVerified} Active`} tone="green" compact />
        <SummaryBadge title="PENDING APPROVAL" value={`${totalPending} Pending`} tone="amber" compact />
      </div>

      <div className="relative mt-4">
        <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
        <input
          value={doctorSearch}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search specialties or doctor names..."
          className="w-full rounded-2xl border border-border bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-primary"
        />
      </div>

      <div className="mt-3 flex gap-2 overflow-x-auto">
        {[
          { key: "all", label: "ALL EXPERTS" },
          { key: "verified", label: "VERIFIED" },
          { key: "pending", label: "PENDING" },
          { key: "suspended", label: "SUSPENDED" },
        ].map((tab) => (
          <FilterChip
            key={tab.key}
            active={activeFilter === tab.key}
            onClick={() => onFilterChange(tab.key as DoctorFilter)}
            label={tab.label}
          />
        ))}
      </div>

      <div className="mt-4 space-y-3">
        {doctors.length === 0 ? (
          <EmptyState label="No doctors match this filter." />
        ) : (
          doctors.map((d) => {
            const dp = d.doctor_profiles?.[0]
            const isVerified = Boolean(dp?.verified)
            const isSuspended = Boolean(dp?.suspended || d.status === "blocked")
            const statusText = isSuspended ? "SUSPENDED" : isVerified ? "VERIFIED" : "PENDING"
            const statusClass = isSuspended
              ? "bg-red-100 text-red-700"
              : isVerified
                ? "bg-green-100 text-green-700"
                : "bg-amber-100 text-amber-700"

            return (
              <div key={d.id} className="rounded-2xl border border-border bg-white p-4 shadow-sm">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-lg font-bold text-foreground">{d.full_name || "Unnamed Doctor"}</p>
                    <p className="text-sm text-muted-foreground">
                      {dp?.qualification || "Poultry Specialist"}
                    </p>
                  </div>
                  <span className={cn("shrink-0 rounded px-2 py-1 text-xs font-bold", statusClass)}>{statusText}</span>
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2 rounded-2xl border border-border bg-muted/30 p-3">
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground">Fee</p>
                    <p className="truncate text-base font-bold text-primary">Rs. {dp?.consultation_fee || 500}</p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground">Rating</p>
                    <p className="truncate text-base font-bold text-foreground">⭐ 4.5</p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground">Location</p>
                    <p className="truncate text-base font-bold text-foreground">{dp?.city || "Gujranwala"}</p>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between gap-3">
                  <button type="button" className="text-sm font-bold text-primary">
                    View profile details
                  </button>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => onToggleVerify(d)}
                      className="rounded-xl border border-border px-3 py-2 text-sm font-semibold text-foreground"
                    >
                      {isVerified ? "Unverify" : "Verify"}
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleSuspend(d)}
                      className={cn(
                        "rounded-xl border px-3 py-2 text-sm font-semibold",
                        isSuspended
                          ? "border-green-300 bg-green-50 text-green-700"
                          : "border-red-300 bg-red-50 text-red-700",
                      )}
                    >
                      {isSuspended ? "Unsuspend" : "Suspend"}
                    </button>
                  </div>
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}

function IntegrationsTab() {
  const [innerTab, setInnerTab] = useState<"api" | "knowledge">("api")

  return (
    <div className="pb-4 pt-4">
      <div className="px-4">
        <h1 className="text-2xl font-bold text-foreground">Settings & Tools</h1>
        <p className="mt-1 text-sm text-muted-foreground">Control API keys and knowledge engines</p>
      </div>

      <div className="mt-4 flex border-b border-border">
        <button
          type="button"
          onClick={() => setInnerTab("api")}
          className={cn(
            "flex-1 border-b-2 py-3 text-sm font-bold",
            innerTab === "api" ? "border-primary text-primary" : "border-transparent text-muted-foreground",
          )}
        >
          API & AI Tools
        </button>
        <button
          type="button"
          onClick={() => setInnerTab("knowledge")}
          className={cn(
            "flex-1 border-b-2 py-3 text-sm font-bold",
            innerTab === "knowledge" ? "border-primary text-primary" : "border-transparent text-muted-foreground",
          )}
        >
          Knowledge Base (4)
        </button>
      </div>

      <div className="px-4 pt-4">
        {innerTab === "api" ? (
          <>
            <p className="mb-3 text-base font-bold text-foreground">Service Providers</p>
            <IntegrationCard
              icon={<Bot className="h-5 w-5 text-primary" />}
              title="OpenAI API"
              subtitle="AI CHATBOT BRAIN"
              description="Powers conversational diagnostics in English, Urdu, and Punjabi."
              placeholder="sk-..."
            />
            <IntegrationCard
              icon={<Bot className="h-5 w-5 text-primary" />}
              title="Gemini API (Google)"
              subtitle="AI CHATBOT BRAIN"
              description="Powers high-speed multilingual diagnostics using gemini-2.5-flash."
              placeholder="AIza..."
            />
            <IntegrationCard
              icon={<Database className="h-5 w-5 text-primary" />}
              title="Supabase Auth & Database"
              subtitle="REALTIME TRIGGERS"
              description="Handles auth registration, file uploads, and realtime messaging."
              placeholder="service-role-key..."
            />
          </>
        ) : (
          <div className="rounded-2xl border border-border bg-white p-5 text-center text-sm text-muted-foreground">
            Knowledge base management screen is ready for the next step.
          </div>
        )}
      </div>
    </div>
  )
}

function IntegrationCard({
  icon,
  title,
  subtitle,
  description,
  placeholder,
}: {
  icon: React.ReactNode
  title: string
  subtitle: string
  description: string
  placeholder: string
}) {
  return (
    <div className="mb-3 rounded-2xl border border-border bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-primary/10 p-2">{icon}</div>
          <div className="min-w-0">
            <p className="truncate text-base font-bold text-foreground">{title}</p>
            <p className="text-xs font-semibold text-muted-foreground">{subtitle}</p>
          </div>
        </div>
        <span className="rounded-full bg-muted px-3 py-1 text-xs font-bold text-muted-foreground">
          DISABLED
        </span>
      </div>

      <p className="mt-3 text-sm text-muted-foreground">{description}</p>
      <p className="mt-3 text-xs font-bold uppercase text-foreground">API Key (Override)</p>

      <div className="mt-2 flex gap-2">
        <input
          placeholder={placeholder}
          className="flex-1 rounded-xl border border-border bg-muted/30 px-3 py-2 text-sm outline-none"
        />
        <button type="button" className="rounded-xl border border-border px-3 py-2 text-sm font-semibold">
          👁
        </button>
        <button type="button" className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white">
          Save
        </button>
      </div>
    </div>
  )
}

function SummaryCard({
  icon,
  label,
  value,
  valueClass,
}: {
  icon: React.ReactNode
  label: string
  value: string
  valueClass?: string
}) {
  return (
    <div className="rounded-2xl border border-border bg-white p-3 shadow-sm">
      <div className="mb-1 inline-flex rounded-xl bg-muted p-2">{icon}</div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={cn("text-xl font-extrabold text-foreground", valueClass)}>{value}</p>
    </div>
  )
}

function SummaryBadge({
  title,
  value,
  tone = "default",
  compact = false,
}: {
  title: string
  value: string
  tone?: "default" | "green" | "amber" | "red"
  compact?: boolean
}) {
  const toneClass =
    tone === "green"
      ? "border-green-200 bg-green-50"
      : tone === "amber"
        ? "border-amber-200 bg-amber-50"
        : tone === "red"
          ? "border-red-200 bg-red-50"
          : "border-border bg-white"

  return (
    <div className={cn("min-w-0 rounded-2xl border p-3", toneClass)}>
      <p className={cn("truncate font-bold uppercase text-muted-foreground", compact ? "text-[10px]" : "text-xs")}>{title}</p>
      <p className={cn("truncate font-extrabold text-foreground", compact ? "text-base" : "text-xl")}>{value}</p>
    </div>
  )
}

function FilterChip({
  label,
  active,
  onClick,
}: {
  label: string
  active: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-bold",
        active ? "bg-primary text-white" : "bg-muted text-muted-foreground",
      )}
    >
      {label}
    </button>
  )
}

function EmptyState({ label }: { label: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-border py-8 text-center text-sm text-muted-foreground">
      {label}
    </div>
  )
}

function AdminNavItem({
  icon,
  label,
  active,
  onClick,
}: {
  icon: React.ReactNode
  label: string
  active: boolean
  onClick: () => void
}) {
  return (
    <button type="button" onClick={onClick} className={cn("flex flex-col items-center gap-1 px-2 py-1", active ? "text-primary" : "text-muted-foreground")}>
      {icon}
      <span className="text-[11px] font-semibold">{label}</span>
    </button>
  )
}
