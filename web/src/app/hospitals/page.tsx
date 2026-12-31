"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

type HospitalType = "Government" | "Private" | "Medical College" | "Healthcare Facility";

type Hospital = {
  id: number;
  name: string;
  city: string;
  district: string;
  state: string;
  type: HospitalType;
  services: string[];
  distanceKm?: number;
  latitude?: number;
  longitude?: number;
  osmType?: string;
  osmId?: string;
}

const hospitalTypes = [
  "All Categories",
  "Government",
  "Private",
  "Medical College",
  "Healthcare Facility",
];

const states = [
  "All States",
  "Andhra Pradesh",
  "Telangana",
  "Nearby",
];

export default function HospitalsPage() {
  const [search, setSearch] = useState("");
  const [selectedType, setSelectedType] = useState("All Categories");
  const [selectedState, setSelectedState] = useState("All States");
  const [nearbyHospitals, setNearbyHospitals] = useState<Hospital[]>([]);
  const [searchHospitals, setSearchHospitals] = useState<Hospital[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [nearbyLoading, setNearbyLoading] = useState(false);
  const [nearbyError, setNearbyError] = useState("");
  const [hasSearchedNearby, setHasSearchedNearby] = useState(false);

  useEffect(() => {
    const query = search.trim();

    if (query.length < 3) {
      setSearchHospitals([]);
      setSearchError("");
      setSearchLoading(false);
      return;
    }

    const controller = new AbortController();

    const timeout = setTimeout(async () => {
      try {
        setSearchLoading(true);
        setSearchError("");

        const response = await fetch(
          `/api/hospitals/search?q=${encodeURIComponent(query)}`,
          {
            method: "GET",
            cache: "no-store",
            signal: controller.signal,
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Hospital search failed.");
        }

        setSearchHospitals(data.results || []);

        if (!data.results?.length) {
          setSearchError(
            "No matching hospital records were found in LocationIQ. Try another name or city."
          );
        }
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") {
          return;
        }

        setSearchError(
          error instanceof Error
            ? error.message
            : "Unable to search hospitals."
        );
        setSearchHospitals([]);
      } finally {
        if (!controller.signal.aborted) {
          setSearchLoading(false);
        }
      }
    }, 600);

    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [search]);

  const filteredHospitals = useMemo(() => {
    const query = search.trim();

    // Manual searches use live LocationIQ search results.
    // Nearby searches use live LocationIQ nearby results.
    const sourceHospitals = query
      ? searchHospitals
      : hasSearchedNearby
        ? nearbyHospitals
        : [];

    const normalizedHospitals = sourceHospitals.map((hospital) => ({
      ...hospital,
      type: String(hospital.type || "").trim(),
    }));

    return normalizedHospitals.filter((hospital) => {
      const matchesType =
        selectedType === "All Categories" ||
        hospital.type === selectedType;

      const matchesState =
        selectedState === "All States" ||
        hospital.state === selectedState;

      return matchesType && matchesState;
    });
  }, [
    search,
    searchHospitals,
    selectedType,
    selectedState,
    nearbyHospitals,
    hasSearchedNearby,
  ]);

  function findNearbyHospitals() {
    setNearbyError("");

    if (!navigator.geolocation) {
      setNearbyError("Location services are not supported by this browser.");
      return;
    }

    setNearbyLoading(true);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;

          const response = await fetch(
            `/api/hospitals/nearby?lat=${latitude}&lng=${longitude}&radius=5000`
          );

          const data = await response.json();

          if (!response.ok) {
            throw new Error(data.error || "Nearby search failed.");
          }

          const results = Array.isArray(data.results) ? data.results : [];

          const mappedHospitals: Hospital[] = results.map(
            (
              place: {
                name?: string;
                address?: string;
                distance?: number;
                latitude?: number;
                longitude?: number;
                osmType?: string;
                osmId?: string;
              },
              index: number
            ) => ({
              id: index + 1,
              name: place.name || "Healthcare Facility",
              city: place.address || "Address unavailable",
              district: "",
              state: "Nearby",
              type: "Healthcare Facility",
              services: ["Nearby facility"],
              distanceKm:
                typeof place.distance === "number"
                  ? place.distance / 1000
                  : undefined,
              latitude: place.latitude,
              longitude: place.longitude,
              osmType: place.osmType,
              osmId: place.osmId,
            })
          );

          setNearbyHospitals(mappedHospitals);
          setHasSearchedNearby(true);
          setSearch("");
          setSelectedType("All Categories");
          setSelectedState("All States");

          if (mappedHospitals.length === 0) {
            setNearbyError("No nearby healthcare facilities were returned. Try again or increase the search radius.");
          }
        } catch (error) {
          setNearbyError(
            error instanceof Error
              ? error.message
              : "Unable to search nearby facilities."
          );
        } finally {
          setNearbyLoading(false);
        }
      },
      (error) => {
        const message =
          error.code === 1
            ? "Location permission was denied. Allow location access in your browser and try again."
            : error.code === 2
              ? "Your current location could not be determined."
              : "Location request timed out. Please try again.";

        setNearbyError(message);
        setNearbyLoading(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 60000,
      }
    );
  }

  function clearFilters() {
    setSearch("");
    setSelectedType("All Categories");
    setSelectedState("All States");
  }

  const governmentCount = filteredHospitals.filter(
    (hospital) => hospital.type === "Government"
  ).length;

  const privateCount = filteredHospitals.filter(
    (hospital) => hospital.type === "Private"
  ).length;

  const medicalCollegeCount = filteredHospitals.filter(
    (hospital) => hospital.type === "Medical College"
  ).length;

  return (
    <main
      className="min-h-screen text-[#23384b]"
      style={{
        backgroundImage:
          "linear-gradient(rgba(248,252,255,0.88), rgba(248,252,255,0.93)), url('/images/hospital.png')",
        backgroundAttachment: "fixed",
        backgroundPosition: "center",
        backgroundSize: "cover",
        backgroundRepeat: "no-repeat",
      }}
    >
      {/* Top bar */}
      <div className="bg-[#153b5b] text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-5 py-2 text-xs sm:text-sm">
          <span>TRINETRA | Healthcare Intelligence</span>
          <span>Independent Healthcare Information Platform</span>
        </div>
      </div>

      {/* Header */}
      <header className="border-b border-slate-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-4">
          <Link href="/" className="flex items-center">
            <img
              src="/brand/trinetra-logo.png"
              alt="TRINETRA Healthcare Intelligence"
              className="h-24 w-auto max-w-[320px] object-contain sm:h-28 sm:max-w-[360px] lg:h-32"
            />
            <img
              src="/brand/ministry-health-logo.svg"
              alt="Ministry of Health and Family Welfare"
              className="ml-3 h-20 w-auto max-w-[145px] object-contain sm:h-24 sm:max-w-[180px] lg:h-28 lg:max-w-[200px]"
            />
          </Link>

          <nav className="flex flex-wrap items-center gap-5 text-sm font-semibold text-[#153b5b]">
            <Link href="/" className="transition hover:text-teal-700">
              Home
            </Link>
            <Link href="/services" className="transition hover:text-teal-700">
              Services
            </Link>
            <Link
              href="/hospitals"
              className="font-bold text-teal-700"
            >
              Hospitals
            </Link>
          </nav>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-5 py-10 sm:py-14">
        {/* Breadcrumb */}
        <div className="mb-7 text-sm text-slate-600">
          <Link href="/" className="hover:text-teal-700">
            Home
          </Link>
          <span className="mx-2">/</span>
          <Link href="/services" className="hover:text-teal-700">
            Services
          </Link>
          <span className="mx-2">/</span>
          <span className="font-semibold text-[#153b5b]">
            Find Hospitals
          </span>
        </div>

        {/* Hero */}
        <section className="rounded-3xl border border-white/80 bg-gradient-to-r from-[#e7f3ff]/95 to-[#e8f8f1]/95 p-7 shadow-sm backdrop-blur-md sm:p-11">
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-teal-700">
            TRINETRA Healthcare Directory
          </p>

          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#153b5b] sm:text-5xl">
            Find Hospitals
          </h1>

          <p className="mt-5 max-w-3xl text-base leading-8 text-slate-700 sm:text-lg">
            Explore healthcare facilities and discover relevant
            hospital information. Search by hospital name, location,
            speciality or category through one connected directory.
          </p>

          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-white bg-white/85 p-5">
              <p className="text-3xl font-extrabold text-[#153b5b]">
                {filteredHospitals.length}
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-600">
                Matching listings
              </p>
            </div>

            <div className="rounded-xl border border-white bg-white/85 p-5">
              <p className="text-3xl font-extrabold text-[#153b5b]">
                {governmentCount}
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-600">
                Government listings
              </p>
            </div>

            <div className="rounded-xl border border-white bg-white/85 p-5">
              <p className="text-3xl font-extrabold text-[#153b5b]">
                {privateCount + medicalCollegeCount}
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-600">
                Other facility listings
              </p>
            </div>
          </div>
        </section>

        {/* Search and filters */}
        <section className="mt-10 rounded-2xl border border-slate-200 bg-white/95 p-6 shadow-md backdrop-blur-md sm:p-8">
          <div>
            <h2 className="text-2xl font-bold text-[#153b5b]">
              Search healthcare facilities
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Search by hospital name, city, district, state or medical speciality.
            </p>
          </div>

          <div className="mt-6 grid gap-5 md:grid-cols-3">
            <div className="md:col-span-3">
              <label
                htmlFor="hospital-search"
                className="mb-2 block text-sm font-bold text-[#23445e]"
              >
                Hospital name or location
              </label>

              <input
                id="hospital-search"
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search a real hospital name or city, e.g. Apollo, Hyderabad..."
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-teal-600 focus:ring-4 focus:ring-teal-100"
              />
              <p className="mt-2 text-xs text-slate-500">
                Enter at least 3 characters. Results are retrieved from LocationIQ.
              </p>
              {searchLoading && (
                <p className="mt-2 text-sm font-medium text-teal-700">
                  Searching real hospital records...
                </p>
              )}
              {searchError && (
                <p role="status" className="mt-2 text-sm text-amber-700">
                  {searchError}
                </p>
              )}
            </div>


            <div>
              <label
                htmlFor="hospital-state"
                className="mb-2 block text-sm font-bold text-[#23445e]"
              >
                State
              </label>

              <select
                id="hospital-state"
                value={selectedState}
                onChange={(event) => setSelectedState(event.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base text-slate-800 outline-none focus:border-teal-600 focus:ring-4 focus:ring-teal-100"
              >
                {states.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end">
              <button
                type="button"
                onClick={clearFilters}
                className="w-full rounded-xl border border-teal-700 px-5 py-3 font-bold text-teal-800 transition hover:bg-teal-50"
              >
                Clear all filters
              </button>
            </div>
          </div>
        </section>

        {/* Nearby hospital search */}
        <section className="mt-6 rounded-2xl border border-teal-100 bg-white/95 p-6 shadow-sm backdrop-blur-md">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-xl font-bold text-[#153b5b]">
                Hospitals near your location
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Allow browser location access to discover healthcare facilities within 5 km.
              </p>
            </div>

            <button
              type="button"
              onClick={findNearbyHospitals}
              disabled={nearbyLoading}
              className="w-full rounded-xl bg-[#087f83] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#06696d] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
            >
              {nearbyLoading ? "Finding nearby hospitals..." : "📍 Use My Current Location"}
            </button>
          </div>

          {nearbyLoading && (
            <p className="mt-4 text-sm font-medium text-teal-700">
              Searching for nearby healthcare facilities...
            </p>
          )}

          {nearbyError && (
            <p role="status" className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
              {nearbyError}
            </p>
          )}
        </section>

        {/* Directory results */}
        <section className="mt-10">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-2xl font-bold text-[#153b5b]">
                Healthcare facilities
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                {filteredHospitals.length} {search.trim() ? "hospital search results" : hasSearchedNearby ? "nearby hospitals" : "hospitals"} found
              </p>
            </div>

            <span className={`rounded-full border px-4 py-2 text-xs font-bold ${
              hasSearchedNearby
                ? "border-teal-200 bg-teal-50 text-teal-800"
                : "border-amber-200 bg-amber-50 text-amber-800"
            }`}>
              {search.trim() ? "LocationIQ hospital search" : hasSearchedNearby ? "LocationIQ nearby results" : "Live hospital search"}
            </span>
          </div>

          {filteredHospitals.length > 0 ? (
            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {filteredHospitals.map((hospital) => (
                <article
                  key={hospital.id}
                  className="flex flex-col rounded-2xl border border-white/80 bg-white/95 p-6 shadow-md backdrop-blur-md transition duration-200 hover:-translate-y-1 hover:shadow-xl"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#e7f5f5] text-2xl">
                      <span aria-hidden="true">🏥</span>
                    </div>

                    <span className={`rounded-full px-3 py-1 text-xs font-bold ${
                      hasSearchedNearby
                        ? "bg-teal-50 text-teal-800"
                        : "bg-amber-50 text-amber-800"
                    }`}>
                      {search.trim() ? "LocationIQ result" : "Nearby result"}
                    </span>
                  </div>

                  <h3 className="mt-5 text-lg font-bold leading-7 text-[#173f5d]"><Link
                          href={`/hospitals/${encodeURIComponent(String(hospital.osmId || hospital.id))}?${new URLSearchParams({
                            name: hospital.name,
                            address: hospital.city,
                            category: hospital.type,
                            latitude: String(hospital.latitude ?? ""),
                            longitude: String(hospital.longitude ?? ""),
                            distanceKm: String(hospital.distanceKm ?? ""),
                            osmType: hospital.osmType || "",
                            osmId: hospital.osmId || "",
                          }).toString()}`}
                          className="text-[#153b5b] transition hover:text-teal-700 hover:underline"
                        >
                          {hospital.name}
                        </Link></h3>

                  <div className="mt-3 space-y-2 text-sm text-slate-600">
                    <p>
                      <span aria-hidden="true">📍</span>{" "}
                      {hospital.city}{hospital.district ? `, ${hospital.district}` : ""}
                    </p>
                    {hospital.state && (
                      <p>
                        <span className="font-semibold text-[#153b5b]">
                          Area:
                        </span>{" "}
                        {hospital.state}
                      </p>
                    )}
                    {typeof hospital.distanceKm === "number" && (
                      <p className="font-semibold text-teal-700">
                        Approximately {hospital.distanceKm.toFixed(2)} km away
                      </p>
                    )}
                  </div>

                  <div className="mt-4">
                    <span
                      className={`inline-flex rounded-full px-3 py-1.5 text-xs font-bold ${
                        hospital.type === "Government"
                          ? "bg-blue-50 text-blue-800"
                          : hospital.type === "Private"
                            ? "bg-teal-50 text-teal-800"
                            : "bg-violet-50 text-violet-800"
                      }`}
                    >
                      {hospital.type}
                    </span>
                  </div>

                  <div className="mt-5 border-t border-slate-100 pt-4">
                    <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                      Listed service categories
                    </p>

                    <div className="flex flex-wrap gap-2">
                      {hospital.services.map((service) => (
                        <span
                          key={service}
                          className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700"
                        >
                          {service}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-auto pt-5">
                    <p className="rounded-lg bg-slate-50 p-3 text-xs leading-5 text-slate-600">
                      Contact details, addresses and facility information
                      have not yet been independently verified.
                    </p>

                    <Link
                      href={`/hospitals/${encodeURIComponent(String(hospital.id))}?${new URLSearchParams({
                        name: hospital.name,
                        address: hospital.city,
                        category: hospital.type,
                        latitude: String(hospital.latitude ?? ""),
                        longitude: String(hospital.longitude ?? ""),
                        distanceKm: String(hospital.distanceKm ?? ""),
                        osmType: hospital.osmType || "",
                        osmId: hospital.osmId || "",
                      }).toString()}`}
                      className="mt-4 inline-flex w-full items-center justify-center rounded-xl bg-[#145b78] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#10465f]"
                    >
                      View Details & Location →
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white/95 px-6 py-14 text-center shadow-sm">
              <div className="text-4xl" aria-hidden="true">
                🔎
              </div>

              <h3 className="mt-4 text-xl font-bold text-[#153b5b]">
                No matching hospitals found
              </h3>

              <p className="mt-2 text-sm text-slate-600">
                Try another name, location, speciality or filter.
              </p>

              <button
                type="button"
                onClick={clearFilters}
                className="mt-5 rounded-lg bg-[#153b5b] px-5 py-3 text-sm font-bold text-white hover:bg-[#24577f]"
              >
                Reset search
              </button>
            </div>
          )}
        </section>

        {/* Directory information */}
        <section className="mt-10 rounded-2xl border border-[#c8e8d2] bg-[#eaf7ed]/95 p-6 shadow-sm backdrop-blur-sm sm:p-8">
          <h2 className="text-xl font-bold text-[#174d38]">
            About this directory
          </h2>

          <p className="mt-3 text-base font-medium leading-8 text-[#355b45]">
            TRINETRA is an independent healthcare intelligence platform.
            Hospital name searches and nearby facility discovery use LocationIQ results.
            These results help users discover healthcare facilities but do
            not independently verify hospital registration, medical services,
            available beds, doctors, appointments or current service
            availability. Demonstration listings may appear before a nearby
            search is performed.
          </p>
        </section>

        {/* Navigation */}
        <div className="mt-10 flex flex-wrap gap-4">
          <Link
            href="/services"
            className="rounded-lg bg-[#153b5b] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#24577f]"
          >
            Back to Services
          </Link>

          <Link
            href="/"
            className="rounded-lg border border-[#153b5b] bg-white/90 px-6 py-3 text-sm font-bold text-[#153b5b] transition hover:bg-blue-50"
          >
            Return Home
          </Link>
        </div>

        {/* Footer */}
        <footer className="mt-12 border-t border-slate-300/70 py-6 text-center text-sm text-slate-600">
          © 2026 TRINETRA – Healthcare Intelligence.
          Independent platform.
        </footer>
      </div>
    </main>
  );
}
