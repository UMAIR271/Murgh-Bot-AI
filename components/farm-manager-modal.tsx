"use client"

import { useState, useEffect } from "react"
import { Plus, Bird, X } from "lucide-react"
import { createClient } from "@/lib/supabase/client"

export function FarmManagerModal({
  onClose,
  user,
  onUpdate,
}: {
  onClose: () => void
  user: any
  onUpdate: () => void
}) {
  const [activeTab, setActiveTab] = useState<"farms" | "mortality" | "vaccines">("farms")
  const [farms, setFarms] = useState<any[]>([])
  const [flocks, setFlocks] = useState<any[]>([])
  const [showAddFarm, setShowAddFarm] = useState(false)
  const [showLogMortality, setShowLogMortality] = useState(false)

  useEffect(() => {
    loadFarms()
  }, [])

  const loadFarms = async () => {
    const supabase = createClient()
    const { data: farmsData } = await supabase
      .from("farms")
      .select("*, flocks(*)")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })

    setFarms(farmsData || [])
    setFlocks(farmsData?.flatMap((f) => f.flocks || []) || [])
  }

  return (
    <div className="absolute inset-0 z-50 flex flex-col bg-card">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <h2 className="text-lg font-bold text-foreground">Farm Management</h2>
        <button onClick={onClose} aria-label="Close" className="rounded-full p-1 text-muted-foreground active:bg-muted">
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-border">
        {[
          { key: "farms", label: "Farms" },
          { key: "mortality", label: "Mortality" },
          { key: "vaccines", label: "Vaccines" },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key as any)}
            className={`flex-1 py-3 text-sm font-semibold ${
              activeTab === tab.key ? "border-b-2 border-primary text-primary" : "text-muted-foreground"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4">
        {activeTab === "farms" && (
          <div className="space-y-4">
            <button
              onClick={() => setShowAddFarm(true)}
              className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border py-4 text-muted-foreground active:border-primary active:text-primary"
            >
              <Plus className="h-5 w-5" />
              Add New Farm
            </button>

            {farms.map((farm) => (
              <div key={farm.id} className="rounded-xl border border-border bg-card p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-card-foreground">{farm.name}</h3>
                    <p className="text-sm text-muted-foreground">{farm.location || "No location"}</p>
                  </div>
                  <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium capitalize text-primary">
                    {farm.farm_type}
                  </span>
                </div>
                <div className="mt-3 border-t border-border pt-3 text-sm text-muted-foreground">
                  {farm.flocks?.length || 0} active flocks
                </div>
              </div>
            ))}

            {farms.length === 0 && (
              <div className="py-8 text-center text-muted-foreground">
                <Bird className="mx-auto mb-2 h-12 w-12 opacity-50" />
                <p>No farms added yet</p>
                <p className="text-sm">Add your first farm to start tracking</p>
              </div>
            )}
          </div>
        )}

        {activeTab === "mortality" && (
          <div className="space-y-4">
            <button
              onClick={() => setShowLogMortality(true)}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary/10 py-4 font-semibold text-primary"
            >
              <Plus className="h-5 w-5" />
              Log Mortality
            </button>
            <div className="rounded-xl border border-border bg-card p-4">
              <h3 className="mb-2 font-semibold text-card-foreground">Recent Logs</h3>
              <p className="text-sm text-muted-foreground">Select a flock and record daily mortality.</p>
            </div>
          </div>
        )}

        {activeTab === "vaccines" && (
          <div className="space-y-4">
            <div className="rounded-xl bg-primary/5 p-4">
              <h4 className="font-semibold text-primary">Recommended Schedule</h4>
              <ul className="mt-2 space-y-2 text-sm text-foreground">
                <li>Day 1: Marek&apos;s Disease</li>
                <li>Day 7: Newcastle + IB</li>
                <li>Day 14: Gumboro (IBD)</li>
                <li>Day 21: Newcastle Booster</li>
                <li>Day 28: Fowl Pox</li>
              </ul>
            </div>
          </div>
        )}
      </div>

      {showAddFarm && (
        <AddFarmModal
          onClose={() => setShowAddFarm(false)}
          user={user}
          onSuccess={() => {
            loadFarms()
            onUpdate()
            setShowAddFarm(false)
          }}
        />
      )}

      {showLogMortality && (
        <LogMortalityModal
          onClose={() => setShowLogMortality(false)}
          flocks={flocks}
          onSuccess={() => {
            loadFarms()
            onUpdate()
            setShowLogMortality(false)
          }}
        />
      )}
    </div>
  )
}

function AddFarmModal({ onClose, user, onSuccess }: { onClose: () => void; user: any; onSuccess: () => void }) {
  const [name, setName] = useState("")
  const [location, setLocation] = useState("")
  const [farmType, setFarmType] = useState("broiler")
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    const supabase = createClient()
    const { error } = await supabase.from("farms").insert({ user_id: user.id, name, location, farm_type: farmType })
    if (error) alert("Failed to add farm: " + error.message)
    else onSuccess()
    setLoading(false)
  }

  return (
    <div className="absolute inset-0 z-[60] flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-card p-6">
        <h3 className="mb-4 text-lg font-bold text-card-foreground">Add New Farm</h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-card-foreground">Farm Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full rounded-lg border border-input bg-background px-4 py-2 text-foreground outline-none focus:border-primary"
              placeholder="e.g., Al-Noor Poultry Farm"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-card-foreground">Location</label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full rounded-lg border border-input bg-background px-4 py-2 text-foreground outline-none focus:border-primary"
              placeholder="e.g., Gujranwala, Punjab"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-card-foreground">Farm Type</label>
            <select
              value={farmType}
              onChange={(e) => setFarmType(e.target.value)}
              className="w-full rounded-lg border border-input bg-background px-4 py-2 text-foreground outline-none focus:border-primary"
            >
              <option value="broiler">Broiler</option>
              <option value="layer">Layer</option>
              <option value="breeder">Breeder</option>
              <option value="desi">Desi</option>
            </select>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 rounded-lg border border-border py-2 font-semibold text-foreground">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="flex-1 rounded-lg bg-primary py-2 font-semibold text-primary-foreground disabled:opacity-50">
              {loading ? "Adding..." : "Add Farm"}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function LogMortalityModal({ onClose, flocks, onSuccess }: { onClose: () => void; flocks: any[]; onSuccess: () => void }) {
  const [selectedFlock, setSelectedFlock] = useState("")
  const [count, setCount] = useState("")
  const [notes, setNotes] = useState("")
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedFlock) {
      alert("Please select a flock")
      return
    }
    setLoading(true)
    const supabase = createClient()
    const { error } = await supabase.from("mortality_logs").insert({
      flock_id: selectedFlock,
      date: new Date().toISOString().split("T")[0],
      count: parseInt(count),
      notes,
    })
    if (error) {
      alert("Failed to log mortality: " + error.message)
    } else {
      const flock = flocks.find((f) => f.id === selectedFlock)
      if (flock) {
        await supabase
          .from("flocks")
          .update({ current_birds: Math.max(0, (flock.current_birds || 0) - parseInt(count)) })
          .eq("id", selectedFlock)
      }
      onSuccess()
    }
    setLoading(false)
  }

  return (
    <div className="absolute inset-0 z-[60] flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-card p-6">
        <h3 className="mb-4 text-lg font-bold text-card-foreground">Log Mortality</h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-card-foreground">Select Flock</label>
            <select
              value={selectedFlock}
              onChange={(e) => setSelectedFlock(e.target.value)}
              required
              className="w-full rounded-lg border border-input bg-background px-4 py-2 text-foreground outline-none focus:border-primary"
            >
              <option value="">Choose a flock</option>
              {flocks.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.breed || f.bird_type} ({f.current_birds} birds)
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-card-foreground">Number of Deaths</label>
            <input
              type="number"
              min="1"
              value={count}
              onChange={(e) => setCount(e.target.value)}
              required
              className="w-full rounded-lg border border-input bg-background px-4 py-2 text-foreground outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-card-foreground">Notes (optional)</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              className="w-full rounded-lg border border-input bg-background px-4 py-2 text-foreground outline-none focus:border-primary"
              placeholder="Any observations..."
            />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 rounded-lg border border-border py-2 font-semibold text-foreground">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="flex-1 rounded-lg bg-primary py-2 font-semibold text-primary-foreground disabled:opacity-50">
              {loading ? "Saving..." : "Save Log"}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
