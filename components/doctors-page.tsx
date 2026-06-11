"use client"

import { useState, useEffect } from "react"
import { Search, Star } from "lucide-react"
import { Header } from "./header"
import {
  ConsultationRequestModal,
  type ConsultDoctor,
} from "./consultation-request-modal"

type Doctor = ConsultDoctor & {
  specialty: string
  location: string
  rating: number
  experience?: string
  verified: boolean
  featured?: boolean
  image: string
  whatsapp: string
}

interface DoctorsPageProps {
  user?: any
  onConsultSubmitted?: () => void
}

const mockDoctors: Doctor[] = [
  {
    id: "mahtab-saeed",
    name: "Dr. Mahtab Saeed",
    specialty: "Poultry Specialist",
    location: "Pakistan",
    rating: 5.0,
    experience: "10+",
    fee: 500,
    verified: true,
    featured: true,
    image: "MS",
    whatsapp: "923054196380",
  },
  {
    id: "1",
    name: "Dr. Usman Ahmed",
    specialty: "Poultry Specialist",
    location: "Gujranwala, Punjab",
    rating: 4.9,
    experience: "10+",
    fee: 500,
    verified: true,
    image: "UA",
    whatsapp: "923001234567",
  },
  {
    id: "2",
    name: "Dr. Ahmed Raza",
    specialty: "Avian Specialist",
    location: "Lahore, Punjab",
    rating: 4.8,
    fee: 500,
    verified: true,
    image: "AR",
    whatsapp: "923001234568",
  },
  {
    id: "3",
    name: "Dr. Imran Siddiqui",
    specialty: "Poultry Nutritionist",
    location: "Faisalabad, Punjab",
    rating: 4.7,
    fee: 600,
    verified: true,
    image: "IS",
    whatsapp: "923001234569",
  },
  {
    id: "4",
    name: "Dr. Hamza Iqbal",
    specialty: "Avian Disease Specialist",
    location: "Multan, Punjab",
    rating: 4.6,
    fee: 500,
    verified: true,
    image: "HI",
    whatsapp: "923001234570",
  },
  {
    id: "5",
    name: "Dr. Bilal Hussain",
    specialty: "Poultry Flock Manager",
    location: "Rawalpindi, Punjab",
    rating: 4.5,
    fee: 400,
    verified: false,
    image: "BH",
    whatsapp: "923001234571",
  },
]

export function DoctorsPage({ user, onConsultSubmitted }: DoctorsPageProps) {
  const [doctors] = useState(mockDoctors)
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null)

  const filteredDoctors = doctors.filter(
    (d) =>
      d.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.specialty.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.location.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const featuredDoctor = filteredDoctors.find((d) => d.featured)
  const otherDoctors = filteredDoctors.filter((d) => !d.featured)

  const openWhatsApp = (phone: string, doctorName: string) => {
    const message = encodeURIComponent(
      `Assalam o Alaikum ${doctorName}, I found you through Murgh Bot and would like to consult about my poultry.`
    )
    window.open(`https://wa.me/${phone}?text=${message}`, "_blank")
  }

  const openConsultModal = (doctor: Doctor) => setSelectedDoctor(doctor)

  return (
    <div className="relative flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      <div className="min-h-0 flex-1 overflow-y-auto pb-4">
      <Header />

      {/* Title */}
      <div className="px-4 py-2">
        <h2 className="text-2xl font-bold text-foreground">Poultry Doctors</h2>
        <p className="text-muted-foreground">Consult with verified Pakistani experts</p>
      </div>

      {/* Search */}
      <div className="px-4 py-2">
        <div className="flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-3">
          <Search className="h-5 w-5 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search doctors or specialties..."
            className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
        </div>
      </div>

      {/* Featured Doctor */}
      {featuredDoctor && (
        <div className="mx-4 mt-4 overflow-hidden rounded-2xl bg-primary">
          <div className="p-1 text-center text-xs font-semibold text-primary-foreground">
            FEATURED SPECIALIST
          </div>
          <div className="flex items-center gap-4 p-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-blue-500 text-xl font-bold text-white">
              {featuredDoctor.image}
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-primary-foreground">{featuredDoctor.name}</h3>
                {featuredDoctor.verified && (
                  <span className="rounded bg-green-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                    VERIFIED
                  </span>
                )}
              </div>
              <p className="text-sm text-primary-foreground/80">{featuredDoctor.specialty}</p>
              <div className="mt-1 flex items-center gap-1 text-sm text-primary-foreground/90">
                <Star className="h-3.5 w-3.5 fill-yellow-400 text-yellow-400" />
                <span>{featuredDoctor.rating}</span>
                <span>({featuredDoctor.experience} Yrs)</span>
              </div>
            </div>
          </div>
          <div className="flex items-center justify-between border-t border-primary-foreground/20 px-4 py-3">
            <span className="text-sm text-primary-foreground">
              Fee: Rs. <span className="font-bold">{featuredDoctor.fee}</span>
            </span>
            <div className="flex gap-2">
              <button 
                onClick={() => openWhatsApp(featuredDoctor.whatsapp, featuredDoctor.name)}
                className="flex items-center gap-1.5 rounded-full bg-green-500 px-4 py-2 text-sm font-semibold text-white"
              >
                WhatsApp
              </button>
              <button
                onClick={() => openConsultModal(featuredDoctor)}
                className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-foreground transition-transform active:scale-95"
              >
                Start Consult
              </button>
            </div>
          </div>
        </div>
      )}

      {/* All Doctors */}
      <h4 className="mt-6 px-4 font-semibold text-foreground">All Verified Doctors</h4>

      <div className="mt-3 space-y-3 px-4">
        {otherDoctors.map((doctor) => (
          <div
            key={doctor.id}
            className="rounded-2xl border border-border bg-card p-4 shadow-sm"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-blue-500 text-lg font-bold text-white">
                {doctor.image}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <h4 className="font-semibold text-foreground">{doctor.name}</h4>
                  {doctor.verified && (
                    <span className="rounded bg-green-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                      VERIFIED
                    </span>
                  )}
                </div>
                <p className="text-sm text-muted-foreground">{doctor.specialty}</p>
                <p className="text-xs text-muted-foreground">{doctor.location}</p>
              </div>
              <div className="flex items-center gap-1 rounded-full bg-yellow-50 px-2 py-1">
                <Star className="h-3.5 w-3.5 fill-yellow-500 text-yellow-500" />
                <span className="text-sm font-semibold text-yellow-700">{doctor.rating}</span>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
              <div>
                <span className="text-xs text-muted-foreground">Consultation Fee</span>
                <p className="font-bold text-primary">Rs. {doctor.fee}</p>
              </div>
              <div className="flex gap-2">
                <button 
                  onClick={() => openWhatsApp(doctor.whatsapp, doctor.name)}
                  className="flex items-center gap-1.5 rounded-full bg-green-500 px-4 py-2 text-sm font-semibold text-white"
                >
                  WhatsApp
                </button>
                <button
                  onClick={() => openConsultModal(doctor)}
                  className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-transform active:scale-95"
                >
                  In-App Consult
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {filteredDoctors.length === 0 && (
        <div className="mt-8 text-center text-muted-foreground">
          <p>No doctors found matching your search.</p>
        </div>
      )}
      </div>

      {selectedDoctor && (
        <ConsultationRequestModal
          doctor={{
            id: selectedDoctor.id,
            name: selectedDoctor.name,
            fee: selectedDoctor.fee,
          }}
          user={user}
          onClose={() => setSelectedDoctor(null)}
          onSuccess={onConsultSubmitted}
        />
      )}
    </div>
  )
}
