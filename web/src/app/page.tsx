
"use client";


import Link from "next/link";import { useState } from "react";

const navigation = [
  { label: "Home", href: "/" },
  { label: "About Us", href: "#about" },
  { label: "Healthcare Services", href: "/services" },
  { label: "Find a Hospital", href: "/hospitals" },
  { label: "Patient Portal", href: "#patient-portal" },
  { label: "Hospital Portal", href: "#hospital-portal" },
  { label: "Contact", href: "#contact" },
  { label: "TRINETRA Admin", href: "/trinetra-admin" },
];

const services = [
  {
    number: "01",
    icon: "✚",
    title: "Hospital Directory",
    description:
      "Discover hospitals, clinics, primary health centres and diagnostic facilities.",
    href: "#hospital-search",
  },
  {
    number: "02",
    icon: "▦",
    title: "Appointments & Tokens",
    description:
      "Access appointment booking, digital tokens and visit management.",
    href: "#patient-portal",
  },
  {
    number: "03",
    icon: "♡",
    title: "Patient Services",
    description:
      "View your appointments, visit history, notifications and authorised reports.",
    href: "#patient-portal",
  },
  {
    number: "04",
    icon: "▤",
    title: "Hospital Administration",
    description:
      "Manage departments, staff, appointments, beds and hospital workflows.",
    href: "#hospital-portal",
  },
  {
    number: "05",
    icon: "◈",
    title: "AI Healthcare Intelligence",
    description:
      "Explore waiting-time predictions, bottleneck analysis and operational insights.",
    href: "#intelligence",
  },
  {
    number: "06",
    icon: "▥",
    title: "Healthcare Authority",
    description:
      "View aggregated healthcare performance and district-level insights.",
    href: "#authority",
  },
];

const notices = [
  "TRINETRA is an independent healthcare intelligence platform.",
  "Hospital directory information will be sourced from public facility registries.",
  "Live hospital operations require authorised facility connections.",
];

export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [noticeIndex, setNoticeIndex] = useState(0);
  const [hospitalResults, setHospitalResults] = useState<
    Array<{
      id: number;
      name: string;
      city: string;
      state?: string;
      category?: string;
      distanceKm?: number;
      latitude?: number;
      longitude?: number;
      osmType?: string;
      osmId?: string;
    }>
  >([]);
  const [selectedFacilityFilter, setSelectedFacilityFilter] = useState("All");
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [searchCompleted, setSearchCompleted] = useState(false);

  const [nearbyResults, setNearbyResults] = useState<Array<{
    id: string;
    name: string;
    address: string;
    distanceKm: number;
    latitude?: number;
    longitude?: number;
    osmType?: string;
    osmId?: string;
    category: string;
  }>>([]);
  const [nearbyLoading, setNearbyLoading] = useState(false);
  const [nearbyError, setNearbyError] = useState("");
  const [selectedDistance, setSelectedDistance] = useState<number | null>(null);

  async function searchNearbyFacilities(distanceKm: number) {
    setSelectedDistance(distanceKm);
    setNearbyLoading(true);
    setNearbyError("");
    setNearbyResults([]);

    if (!navigator.geolocation) {
      setNearbyError("Location services are not supported by this browser.");
      setNearbyLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;
          const response = await fetch(
            `/api/hospitals/nearby?lat=${latitude}&lng=${longitude}&radius=${distanceKm * 1000}`,
            { cache: "no-store" }
          );
          const data = await response.json();

          if (!response.ok) {
            throw new Error(data.error || "Nearby facility search failed.");
          }

          const results = Array.isArray(data.results) ? data.results : [];

          setNearbyResults(results.map((place: {
            id: string | number;
            name?: string;
            address?: string;
            distance?: number;
            type?: string;
            category?: string;
          latitude?: number;
            longitude?: number;
            osmType?: string;
            osmId?: string;
          }) => {
            const name = place.name || "Healthcare facility";
            const lowerName = name.toLowerCase();
            let category = place.category || "Other Healthcare Facility";

            if (/diagnostic|pathology|laboratory|lab centre|scan centre/.test(lowerName)) {
              category = "Diagnostic Centre";
            } else if (/clinic|polyclinic|dental|medical centre|medical center/.test(lowerName)) {
              category = "Clinic";
            } else if (/hospital/.test(lowerName)) {
              category = "Hospital";
            }

            return {
              id: String(place.id),
              name,
              address: place.address || "Address unavailable",
              distanceKm: typeof place.distance === "number" ? place.distance / 1000 : 0,
              latitude: place.latitude,
              longitude: place.longitude,
              osmType: place.osmType || "",
              osmId: place.osmId || "",
              category,
            };
          }));
        } catch (error) {
          setNearbyError(
            error instanceof Error ? error.message : "Unable to find nearby facilities."
          );
        } finally {
          setNearbyLoading(false);
        }
      },
      (error) => {
        const message =
          error.code === error.PERMISSION_DENIED
            ? "Location permission was denied. Allow location access in your browser and try again."
            : error.code === error.POSITION_UNAVAILABLE
            ? "Your current location is unavailable. Please try again."
            : "Location request timed out. Please try again.";

        setNearbyError(message);
        setNearbyLoading(false);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 }
    );
  }

  const filteredHospitalResults = hospitalResults.filter((hospital) => {
    const category = String(hospital.category || "").trim().toLowerCase();
    const name = String(hospital.name || "").trim().toLowerCase();

    const isHospital =
      /\b(hospital|nursing home|nursing_home)\b/.test(category) ||
      /\b(hospital|nursing home)\b/.test(name);

    const isClinic =
      /\b(clinic|doctor|doctors|dentist|dental)\b/.test(category) ||
      /\b(clinic|dental clinic|doctors clinic|dentist)\b/.test(name);

    const isDiagnosticCentre =
      /\b(diagnostic|diagnostics|laboratory|laboratories|pathology)\b/.test(category) ||
      /\b(diagnostic|diagnostics|laboratory|laboratories|pathology lab|scan centre|scan center)\b/.test(name);

    if (selectedFacilityFilter === "All") return true;
    if (selectedFacilityFilter === "Hospitals") return isHospital;
    if (selectedFacilityFilter === "Clinics") return isClinic;
    if (selectedFacilityFilter === "Diagnostic Centres") return isDiagnosticCentre;

    return !isHospital && !isClinic && !isDiagnosticCentre;
  });

  async function handleSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const query = search.trim();

    if (!query) {
      setSearchError("Please enter a city, district or six-digit PIN code.");
      return;
    }

    if (/^\\d+$/.test(query) && !/^\\d{6}$/.test(query)) {
      setSearchError("Please enter a valid six-digit Indian PIN code.");
      setHospitalResults([]);
      setSearchCompleted(false);
      return;
    }

    setSearchLoading(true);
    setSearchError("");
    setHospitalResults([]);
    setSelectedFacilityFilter("All");
    setSearchCompleted(false);

    try {
      const response = await fetch(
        `/api/hospitals/search?q=${encodeURIComponent(query)}`,
        { cache: "no-store" }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Hospital search failed. Please try again.");
      }

      setHospitalResults(Array.isArray(data.results) ? data.results : []);
      setSearchCompleted(true);
    } catch (error) {
      setSearchError(
        error instanceof Error
          ? error.message
          : "Unable to search hospitals right now."
      );
    } finally {
      setSearchLoading(false);
    }
  }

  return (
    <main className="trinetra-site-shell min-h-screen bg-white text-[#263445]">

      {/* Full-page TRINETRA photographic background */}
      
<div className="trinetra-photo-backdrop" aria-hidden="true">
  <img src="/images/hospital.png" alt="" />
  <img src="/images/aiims.png" alt="" />
  <img src="/images/delhi.png" alt="" />
</div>



      {/* Utility navigation */}
      <div className="bg-[#153b5b] text-white">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-2 px-5 py-2 text-[13px]">
          <div className="flex flex-wrap items-center gap-4">
            <span className="font-semibold tracking-wide">
              TRINETRA HEALTHCARE INTELLIGENCE
            </span>
            <span className="hidden text-blue-100 sm:inline">
              Independent digital healthcare platform
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <a href="#main-content" className="hover:underline">
              Skip to Main Content
            </a>
            <a href="#accessibility" className="hover:underline">
              Accessibility
            </a>
            <span>English</span>
            <span className="text-blue-200">తెలుగు (Coming soon)</span>
          </div>
        </div>
      </div>

      {/* Identity header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-4 px-5 py-3">
          <div className="flex shrink-0 items-center gap-6">
            <a href="/" aria-label="TRINETRA home">
              <img
                src="/brand/trinetra-logo.png"
                alt="TRINETRA Healthcare Intelligence"
                className="h-24 w-[210px] object-contain sm:h-32 sm:w-[280px] lg:h-36 lg:w-[340px]"
              />
            </a>

            <div className="h-[110px] w-px lg:h-[125px] bg-slate-300" />

            <img
              src="/brand/ministry-health-logo.svg"
              alt="Ministry of Health and Family Welfare"
              className="h-20 w-[130px] object-contain sm:h-28 sm:w-[170px] lg:h-32 lg:w-[200px]"
            />
          </div>

          <div className="hidden text-right lg:block">
            <p className="text-lg font-bold text-[#153b5b] lg:text-2xl">
              See beyond. Predict better. Care smarter.
            </p>
            <p className="mt-2 text-base text-slate-500 lg:text-lg">
              Connecting patients, hospitals and healthcare intelligence
            </p>
          </div>

          <div className="hidden items-center gap-3 md:flex">
            <a
              href="/login?role=Patient"
              className="border border-[#153b5b] px-6 py-3.5 text-sm font-semibold text-[#153b5b] hover:bg-slate-50"
            >
              Patient Login
            </a>
            <a
              href="/login?role=Hospital%20Administrator"
              className="bg-[#087c78] px-6 py-3.5 text-sm font-semibold text-white hover:bg-[#06645f]"
            >
              Hospital Login
            </a>
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            className="border border-slate-300 px-4 py-2 text-base font-semibold md:hidden"
            aria-expanded={menuOpen}
            aria-label="Toggle navigation"
          >
            {menuOpen ? "Close" : "Menu"}
          </button>
        </div>

        {/* Main navigation */}
        <nav className="border-t border-slate-200 bg-[#f8fafc]">
          <div
            className={`mx-auto max-w-[1400px] px-5 ${
              menuOpen ? "block" : "hidden"
            } md:block`}
          >
            <div className="flex flex-col md:flex-row md:items-center">
              {navigation.map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className="border-b border-slate-200 px-5 py-5 text-sm font-semibold text-[#263445] transition hover:bg-[#eaf3f5] hover:text-[#087c78] md:border-b-0"
                >
                  {item.label}
                </a>
              ))}

              <a
                href="/login"
                className="my-3 bg-[#153b5b] px-6 py-4 text-center text-sm font-semibold text-white hover:bg-[#0e2e49] md:ml-auto"
              >
                Login / Register
              </a>
            </div>
          </div>
        </nav>
      </header>

      {/* Notice ticker */}
      <section className="border-b border-amber-200 bg-[#fffaf0]">
        <div className="mx-auto flex max-w-[1400px] items-center gap-3 px-5 py-3">
          <span className="shrink-0 bg-[#a65b12] px-3 py-1.5 text-xs font-bold tracking-wider text-white">
            ANNOUNCEMENT
          </span>

          <p className="flex-1 text-sm leading-5 text-[#67451f]">
            {notices[noticeIndex]}
          </p>

          <div className="flex shrink-0 gap-2">
            <button
              type="button"
              onClick={() =>
                setNoticeIndex((noticeIndex + notices.length - 1) % notices.length)
              }
              aria-label="Previous announcement"
              className="border border-amber-300 px-2 py-1 text-sm"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={() => setNoticeIndex((noticeIndex + 1) % notices.length)}
              aria-label="Next announcement"
              className="border border-amber-300 px-2 py-1 text-sm"
            >
              ›
            </button>
          </div>
        </div>
      </section>

      <div id="main-content">
        {/* TRINETRA Image-led Glassmorphism Hero */}
        <section className="trinetra-hero relative isolate overflow-hidden">
          <div className="mx-auto grid min-h-[690px] max-w-[1550px] items-center gap-10 px-5 py-16 md:grid-cols-[1.08fr_0.92fr] md:px-10 lg:gap-14 lg:py-24">

            {/* Introduction card */}
            <div className="trinetra-glass-card rounded-[28px] p-7 sm:p-10 lg:p-12">

              <div className="mb-7 inline-flex items-center gap-3 rounded-full border border-teal-200/80 bg-white/80 px-5 py-3 text-xs font-bold uppercase tracking-[0.16em] text-[#087c78] sm:text-sm">
                <span className="h-2.5 w-2.5 rounded-full bg-[#087c78]" />
                A Connected Healthcare Ecosystem
              </div>

              <h1 className="max-w-3xl text-4xl font-extrabold leading-[1.12] tracking-tight text-[#153b5b] sm:text-5xl lg:text-[66px]">
                Healthcare services.
                <span className="mt-2 block text-[#087c78]">
                  Connected intelligently.
                </span>
              </h1>

              <p className="mt-7 max-w-2xl text-base leading-8 text-slate-700 sm:text-lg lg:text-xl">
                TRINETRA brings healthcare facility discovery, patient
                services, hospital operations and AI-assisted intelligence
                together through one unified digital platform.
              </p>

              <div className="mt-9 flex flex-wrap gap-4">
                <a
                  href="#services"
                  className="rounded-xl bg-[#087c78] px-7 py-4 text-base font-bold text-white shadow-lg transition hover:-translate-y-1 hover:bg-[#06645f]"
                >
                  EXPLORE SERVICES →
                </a>

                <a
                  href="#about"
                  className="rounded-xl border border-[#153b5b]/30 bg-white/90 px-7 py-4 text-base font-bold text-[#153b5b] transition hover:bg-white"
                >
                  ABOUT TRINETRA
                </a>
              </div>

              <div className="mt-10 flex flex-wrap gap-x-7 gap-y-4 border-t border-slate-300/70 pt-6 text-sm font-semibold text-[#153b5b] sm:text-base">
                <span>✓ Patient-focused access</span>
                <span>✓ Hospital connectivity</span>
                <span>✓ AI-assisted insights</span>
              </div>
            </div>

            {/* Healthcare service access card */}
            <div className="trinetra-glass-card overflow-hidden rounded-[28px]">

              <div className="border-b border-slate-200 bg-[#eaf5ff]/90 px-7 py-8 text-[#153b5b] backdrop-blur-md sm:px-9">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-700 sm:text-sm">
                  Citizen and Healthcare Access
                </p>

                <h2 className="mt-3 text-2xl font-bold sm:text-3xl">
                  How can we assist you?
                </h2>

                <p className="mt-3 text-sm leading-6 text-slate-600 sm:text-base">
                  Access healthcare services through one connected platform.
                </p>
              </div>

              <div className="space-y-3 p-5 sm:p-7">
                {[
                  ["✚", "Find a healthcare facility", "Search hospitals and clinics", "#hospital-search"],
                  ["▦", "Appointments and tokens", "Access appointment services", "#patient-portal"],
                  ["♡", "Patient services", "Explore patient portal", "#patient-portal"],
                  ["▤", "Hospital services", "Access hospital portal", "#hospital-portal"],
                ].map(([icon, title, subtitle, href]) => (
                  <a
                    key={title}
                    href={href}
                    className="group flex items-center gap-4 rounded-2xl border border-white/80 bg-white/85 p-4 transition hover:-translate-y-1 hover:border-teal-300 hover:bg-teal-50 hover:shadow-lg sm:p-5"
                  >
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#e8f5f3] text-2xl text-[#087c78] sm:h-14 sm:w-14">
                      {icon}
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="block text-base font-bold text-[#153b5b] sm:text-lg">
                        {title}
                      </span>
                      <span className="mt-1 block text-sm text-slate-600 sm:text-base">
                        {subtitle}
                      </span>
                    </span>

                    <span className="text-2xl text-slate-400 transition group-hover:translate-x-1 group-hover:text-[#087c78]">
                      ›
                    </span>
                  </a>
                ))}
              </div>

              <div className="mx-5 mb-6 rounded-xl border border-amber-200 bg-amber-50/95 px-5 py-4 sm:mx-7">
                <p className="text-sm font-bold text-amber-800">
                  Service availability notice
                </p>
                <p className="mt-1 text-sm leading-6 text-amber-900/80">
                  Live hospital operations are displayed only when verified
                  hospital connections are available.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Quick access strip */}
        <section className="border-b border-slate-200 bg-white">
          <div className="mx-auto grid max-w-[1400px] grid-cols-2 divide-x divide-slate-200 px-5 md:grid-cols-4">
            {[
              ["01", "Patient Services"],
              ["02", "Hospital Network"],
              ["03", "AI Intelligence"],
              ["04", "Authority Insights"],
            ].map(([number, title]) => (
              <a
                key={number}
                href="#services"
                className="flex items-center gap-3 px-4 py-5 hover:bg-slate-50"
              >
                <span className="text-sm font-bold text-[#087c78]">
                  {number}
                </span>
                <span className="text-[13px] font-bold text-[#153b5b]">
                  {title}
                </span>
              </a>
            ))}
          </div>
        </section>

        {/* Services directory */}
        <section id="services" className="mx-auto max-w-[1400px] px-5 py-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#087c78]">
                Digital healthcare directory
              </p>
              <h2 className="mt-2 text-4xl font-bold text-[#153b5b]">
                Services and Portals
              </h2>
              <p className="mt-3 max-w-2xl text-base leading-7 text-slate-500">
                Explore the services available to patients, healthcare
                professionals, hospital administrators and authorities.
              </p>
            </div>

            <a
              href="#contact"
              className="text-sm font-bold text-[#087c78] hover:underline"
            >
              View platform information →
            </a>
          </div>

          <div className="mt-9 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((service) => (
              <a
                href={service.href}
                key={service.number}
                className="group border border-slate-200 bg-white p-6 transition hover:border-[#087c78] hover:shadow-md"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-12 w-12 items-center justify-center bg-[#eaf4f3] text-2xl text-[#087c78]">
                    {service.icon}
                  </span>
                  <span className="text-[13px] font-bold tracking-wider text-slate-400">
                    {service.number}
                  </span>
                </div>

                <h3 className="mt-5 text-lg font-bold text-[#153b5b] group-hover:text-[#087c78]">
                  {service.title}
                </h3>

                <p className="mt-2 min-h-[52px] text-sm leading-6 text-slate-500">
                  {service.description}
                </p>

                <p className="mt-5 border-t border-slate-100 pt-4 text-[13px] font-bold text-[#087c78]">
                  ACCESS SERVICE →
                </p>
              </a>
            ))}
          </div>
        </section>

        {/* Hospital search */}
        <section
          id="hospital-search"
          className="border-y border-slate-200 bg-[#f3f7fa]"
        >
          <div className="mx-auto grid max-w-[1400px] gap-10 px-5 py-16 md:grid-cols-[1fr_0.75fr]">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#087c78]">
                Healthcare facility discovery
              </p>
              <h2 className="mt-2 text-4xl font-bold text-[#153b5b]">
                Find a Hospital
              </h2>
              <p className="mt-4 max-w-xl text-base leading-7 text-slate-600">
                Discover healthcare facilities by location. The directory
                will distinguish hospitals, clinics, primary health centres,
                community health centres and diagnostic facilities.
              </p>

              <form
                onSubmit={handleSearch}
                className="mt-7 flex max-w-2xl flex-col gap-3 sm:flex-row"
              >
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Enter city, district or PIN code"
                  aria-label="Search healthcare facilities by location"
                  className="min-h-12 flex-1 border border-slate-300 bg-white px-4 text-base outline-none focus:border-[#087c78] focus:ring-2 focus:ring-teal-100"
                />
                <button
                  type="submit"
                  className="bg-[#153b5b] px-7 py-3 text-sm font-bold text-white hover:bg-[#0e2e49]"
                >
                  SEARCH FACILITIES
                </button>
              </form>

              {searchLoading && (
                <div className="mt-5 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-[#153b5b]">
                  Searching LocationIQ for hospitals near {search}...
                </div>
              )}

              {searchError && (
                <div role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                  {searchError}
                </div>
              )}

              {searchCompleted && (
                <div className="mt-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-lg font-bold text-[#153b5b]">
                      Healthcare facilities matching "{search}"
                    </h3>
                    <span className="text-sm font-semibold text-teal-700">
                      {filteredHospitalResults.length} of {hospitalResults.length} results
                    </span>
                  </div>

                  {hospitalResults.length > 0 ? (
                    <>
                      <div className="flex flex-wrap gap-2">
                        {["All", "Hospitals", "Clinics", "Diagnostic Centres", "Other Facilities"].map((filter) => (
                          <button
                            key={filter}
                            type="button"
                            onClick={() => setSelectedFacilityFilter(filter)}
                            className={`rounded-full border px-3 py-2 text-xs font-semibold transition ${
                              selectedFacilityFilter === filter
                                ? "border-[#087c78] bg-[#087c78] text-white"
                                : "border-slate-200 bg-white text-[#153b5b] hover:border-teal-500"
                            }`}
                          >
                            {filter}
                          </button>
                        ))}
                      </div>

                      {filteredHospitalResults.length > 0 ? (
                        <div className="grid gap-3">
                          {filteredHospitalResults.map((hospital, index) => (
                            <div
                              key={`${hospital.id}-${index}`}
                              className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                            >
                              <div className="flex flex-wrap items-start justify-between gap-2">
                                <p className="font-bold text-[#153b5b]"><Link
                              href={`/hospitals/${encodeURIComponent(String(hospital.osmId || hospital.id))}?${new URLSearchParams({
                                name: hospital.name,
                                address: hospital.city,
                                category: hospital.category || "Healthcare Facility",
                                latitude: String(hospital.latitude ?? ""),
                                longitude: String(hospital.longitude ?? ""),
                                osmType: hospital.osmType || "",
                                osmId: hospital.osmId || "",
                                distanceKm: String(hospital.distanceKm ?? ""),
                              }).toString()}`}
                              className="font-bold text-[#153b5b] hover:text-teal-700 hover:underline"
                            >
                              {hospital.name}
                            </Link></p>
                                <span className="rounded-full border border-teal-100 bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
                                  {hospital.category || "Other Healthcare Facility"}
                                </span>
                              </div>
                              <p className="mt-2 text-sm leading-6 text-slate-600">
                                {hospital.city}
                              </p>
                              {hospital.state && (
                                <p className="mt-1 text-xs text-slate-500">
                                  {hospital.state}
                                </p>
                              )}
                              {typeof hospital.distanceKm === "number" && (
                                <p className="mt-2 text-xs font-semibold text-[#087c78]">
                                  <span aria-hidden="true">📍 </span>
                                  {hospital.distanceKm.toFixed(2)} km from searched location
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                          No facilities found in this category. Try another filter.
                        </p>
                      )}
                    </>
                  ) : (
                    <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                      No matching hospital records were returned for this location.
                      Try another PIN code or search by city.
                    </p>
                  )}

                  <p className="text-xs leading-5 text-slate-500">
                    Source: LocationIQ mapped places. Listings may be incomplete
                    and have not been independently verified by TRINETRA.
                  </p>

                  <a
                    href="/hospitals"
                    className="inline-block text-sm font-bold text-teal-700 hover:underline"
                  >
                    Open Hospital Directory →
                  </a>
                </div>
              )}

              <p className="mt-3 text-[13px] text-slate-500">
                Facility data will include source and verification information
                wherever available.
              </p>
            </div>

            <div className="border border-slate-200 bg-white p-6">
              <h3 className="text-lg font-bold text-[#153b5b] lg:text-2xl">
                Search by distance
              </h3>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                Find healthcare facilities around your current location.
                Select a search radius and allow location access when prompted.
              </p>

              <div className="mt-5 grid grid-cols-2 gap-3">
                {[5, 10].map((distance) => (
                  <button
                    key={distance}
                    type="button"
                    onClick={() => searchNearbyFacilities(distance)}
                    disabled={nearbyLoading}
                    className={`rounded-lg border px-4 py-3 text-center text-sm font-bold transition ${
                      selectedDistance === distance
                        ? "border-[#087c78] bg-[#087c78] text-white"
                        : "border-slate-200 bg-white text-[#153b5b] hover:border-teal-500 hover:bg-teal-50"
                    } disabled:cursor-not-allowed disabled:opacity-60`}
                  >
                    {distance} km
                  </button>
                ))}
              </div>

              {nearbyLoading && (
                <p className="mt-4 rounded-lg bg-blue-50 p-3 text-sm text-blue-800">
                  Finding healthcare facilities within {selectedDistance} km...
                </p>
              )}

              {nearbyError && (
                <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  {nearbyError}
                </p>
              )}

              {!nearbyLoading && !nearbyError && selectedDistance !== null && (
                <div className="mt-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bold text-[#153b5b]">
                      Nearby facilities
                    </p>
                    <span className="text-sm font-semibold text-teal-700">
                      {nearbyResults.length} found
                    </span>
                  </div>

                  {nearbyResults.length > 0 ? (
                    nearbyResults.map((facility) => (
                      <div key={facility.id} className="rounded-xl border border-slate-200 bg-white p-4">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <Link
                            href={`/hospitals/${encodeURIComponent(String(facility.osmId || facility.id))}?${new URLSearchParams({
                              name: facility.name,
                              address: facility.address,
                              category: facility.category,
                              latitude: String(facility.latitude ?? ""),
                              longitude: String(facility.longitude ?? ""),
                              osmType: facility.osmType || "",
                              osmId: facility.osmId || "",
                              distanceKm: String(facility.distanceKm ?? ""),
                            }).toString()}`}
                            className="font-bold text-[#153b5b] hover:text-teal-700 hover:underline"
                          >
                            {facility.name}
                          </Link>
                          <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
                            {facility.category}
                          </span>
                        </div>
                        <p className="mt-2 text-sm leading-6 text-slate-600">
                          {facility.address}
                        </p>
                        <p className="mt-2 text-xs font-semibold text-[#087c78]">
                          📍 {facility.distanceKm.toFixed(2)} km away
                        </p>
                      </div>
                    ))
                  ) : (
                    <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                      No mapped facilities were found within {selectedDistance} km.
                      Try the 10 km option.
                    </p>
                  )}
                  <p className="text-xs leading-5 text-slate-500">
                    Source: LocationIQ mapped places. Results may be incomplete
                    and have not been independently verified by TRINETRA.
                  </p>
                </div>
              )}

              <div className="mt-5 border-t border-slate-100 pt-4">
                <p className="text-[13px] font-semibold text-amber-700">
                  Live operational data not connected
                </p>
                <p className="mt-2 text-[13px] leading-5 text-slate-500">
                  Live bed availability, doctor availability and queue
                  information will only be displayed when verified
                  hospital integrations provide that data.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* About */}
        <section id="about" className="mx-auto grid max-w-[1400px] gap-8 px-5 py-16 md:grid-cols-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#087c78]">
              About the initiative
            </p>
            <h2 className="mt-3 text-4xl font-bold leading-tight text-[#153b5b]">
              Building a connected and intelligent healthcare ecosystem.
            </h2>
          </div>

          <div className="text-base leading-8 text-slate-600">
            TRINETRA is an independent digital healthcare platform being
            developed to improve healthcare access, connect hospital
            workflows and provide AI-assisted operational insights.

            <p className="mt-4">
              The platform is designed to support healthcare teams.
              AI predictions are advisory and must never replace clinical
              judgement, emergency triage or professional medical care.
            </p>
          </div>
        </section>

        {/* Platform information */}
        <section className="bg-transparent py-5">
          <div className="mx-auto grid max-w-[1400px] gap-6 px-5 py-8 md:grid-cols-3">
            <div className="rounded-2xl border border-emerald-100 bg-[#effaf3]/90 p-7 text-[#174d38] shadow-sm backdrop-blur-md">
              <p className="text-base font-bold">Independent Platform</p>
              <p className="mt-3 text-sm leading-6 text-[#496b59]">
                TRINETRA is independently developed and is not an official
                Ministry or government department website.
              </p>
            </div>
            <div className="rounded-2xl border border-emerald-100 bg-[#effaf3]/90 p-7 text-[#174d38] shadow-sm backdrop-blur-md">
              <p className="text-base font-bold">Verified Facility Information</p>
              <p className="mt-3 text-sm leading-6 text-[#496b59]">
                Public facility information will be sourced from recognised
                registries and other reliable sources.
              </p>
            </div>
            <div className="rounded-2xl border border-emerald-100 bg-[#effaf3]/90 p-7 text-[#174d38] shadow-sm backdrop-blur-md">
              <p className="text-base font-bold">Transparent AI Assistance</p>
              <p className="mt-3 text-sm leading-6 text-[#496b59]">
                Predictions and operational insights will identify their
                data source and limitations.
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* Footer */}
      <footer id="contact" className="bg-[#102b43] text-white">
        <div className="mx-auto grid max-w-[1400px] gap-10 px-5 py-12 md:grid-cols-4">
          <div>
            <img
              src="/brand/trinetra-logo.png"
              alt="TRINETRA"
              className="h-20 w-auto max-w-[170px] object-contain"
            />
            <p className="mt-3 max-w-xs text-sm leading-6 text-slate-300">
              See beyond. Predict better. Care smarter.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider">
              Quick Links
            </h3>
            <div className="mt-5 flex flex-col gap-3 text-sm text-slate-300">
              <a href="#about" className="hover:text-white">About TRINETRA</a>
              <a href="#services" className="hover:text-white">Our Services</a>
              <a href="#hospital-search" className="hover:text-white">Find a Hospital</a>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider">
              Portals
            </h3>
            <div className="mt-5 flex flex-col gap-3 text-sm text-slate-300">
              <a href="/login" className="hover:text-white">Patient Portal</a>
              <a href="/login" className="hover:text-white">Hospital Portal</a>
              <a href="#authority" className="hover:text-white">Authority Portal</a>
            </div>
          </div>

          <div id="accessibility">
            <h3 className="text-sm font-bold uppercase tracking-wider">
              Important Information
            </h3>
            <p className="mt-5 text-sm leading-6 text-slate-300">
              TRINETRA is an independent platform. It is not affiliated
              with or endorsed by the Ministry of Health and Family Welfare
              or any government department.
            </p>
          </div>
        </div>

        <div className="border-t border-slate-700 px-5 py-5 text-center text-xs text-slate-400">
          © 2026 TRINETRA Healthcare Intelligence.
          All rights reserved.
        </div>
      </footer>
    </main>
  );
}
