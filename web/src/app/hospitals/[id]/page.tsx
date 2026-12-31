import { connection } from "next/server";
import HospitalCareServices from "./HospitalCareServices";
import HospitalOperationsSnapshot from "./HospitalOperationsSnapshot";
import Link from "next/link";

type DetailsPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    name?: string;
    address?: string;
    category?: string;
    latitude?: string;
    longitude?: string;
    distanceKm?: string;
    osmType?: string;
    osmId?: string;
  }>;
};

function InfoCard({
  label,
  value,
  description,
}: {
  label: string;
  value: string;
  description?: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
        {label}
      </p>
      <p className="mt-2 text-base font-semibold text-[#173f5d]">{value}</p>
      {description && (
        <p className="mt-1 text-xs leading-5 text-slate-500">{description}</p>
      )}
    </div>
  );
}

function UnavailableCard({ title }: { title: string }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4">
      <p className="font-semibold text-slate-700">{title}</p>
      <p className="mt-1 text-sm text-slate-500">
        This information is not available in the current facility record.
      </p>
    </div>
  );
}

export default async function HospitalDetailsPage({
  params,
  searchParams,
}: DetailsPageProps) {
  await connection();
  const { id } = await params;
  const query = await searchParams;

  const name = query.name || "Healthcare Facility";
  const address = query.address || "Address unavailable";
  const category = query.category || "Healthcare Facility";

  const latitude = Number(query.latitude);
  const longitude = Number(query.longitude);

  const hasCoordinates =
    query.latitude !== undefined &&
    query.longitude !== undefined &&
    query.latitude.trim() !== "" &&
    query.longitude.trim() !== "" &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180;

  const distance = Number(query.distanceKm);
  const hasDistance =
    query.distanceKm !== undefined &&
    query.distanceKm.trim() !== "" &&
    Number.isFinite(distance) &&
    distance >= 0;

  const mapUrl = hasCoordinates
    ? `https://www.openstreetmap.org/export/embed.html?bbox=${longitude - 0.01}%2C${latitude - 0.01}%2C${longitude + 0.01}%2C${latitude + 0.01}&layer=mapnik&marker=${latitude}%2C${longitude}`
    : "";

  const directionsUrl = hasCoordinates
    ? `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name}, ${address}`)}`;

  const osmType = (query.osmType || "").toLowerCase();
  const osmId = query.osmId || "";

  let contact: {
    phone?: string;
    website?: string;
    email?: string;
    openingHours?: string;
  } = {};

  if (
    ["node", "way", "relation"].includes(osmType) &&
    /^\d+$/.test(osmId) &&
    process.env.LOCATIONIQ_API_KEY
  ) {
    try {
      const prefix =
        osmType === "node" ? "N" :
        osmType === "way" ? "W" : "R";

      const lookupUrl = new URL("https://us1.locationiq.com/v1/lookup");
      lookupUrl.searchParams.set("key", process.env.LOCATIONIQ_API_KEY);
      lookupUrl.searchParams.set("osm_ids", `${prefix}${osmId}`);
      lookupUrl.searchParams.set("format", "json");
      lookupUrl.searchParams.set("addressdetails", "1");
      lookupUrl.searchParams.set("extratags", "1");

      const response = await fetch(lookupUrl.toString(), {
        headers: { Accept: "application/json" },
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      });

      if (response.ok) {
        const data: unknown = await response.json();

        if (Array.isArray(data) && data.length > 0) {
          const first = data[0] as Record<string, unknown>;
          const tags =
            first.extratags && typeof first.extratags === "object"
              ? first.extratags as Record<string, unknown>
              : {};

          const readTag = (...keys: string[]) => {
            for (const key of keys) {
              const value = tags[key];
              if (typeof value === "string" && value.trim()) {
                return value.trim();
              }
            }
            return undefined;
          };

          contact = {
            phone: readTag("phone", "contact:phone", "mobile"),
            website: readTag("website", "contact:website"),
            email: readTag("email", "contact:email"),
            openingHours: readTag("opening_hours"),
          };
        }
      }
    } catch (error) {
      console.error(
        "[TRINETRA Hospital Profile]",
        error instanceof Error ? error.message : "Contact lookup failed"
      );
    }
  }

  const websiteUrl = contact.website
    ? contact.website.startsWith("https://") ||
      contact.website.startsWith("http://")
      ? contact.website
      : `https://${contact.website}`
    : undefined;

  const phoneHref = contact.phone
    ? contact.phone.replace(/[^\d+]/g, "")
    : "";

  return (
    <main className="min-h-screen bg-gradient-to-br from-[#edf7fa] via-white to-[#eef8f3] px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-7xl">
        <Link
          href="/hospitals"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#145b78] hover:underline"
        >
          ← Back to Hospital Directory
        </Link>

        {/* Hospital identity */}
        <section className="mt-6 overflow-hidden rounded-3xl border border-white bg-white shadow-lg">
          <div className="relative overflow-hidden bg-gradient-to-r from-[#124b68] to-[#168477] px-6 py-9 text-white sm:px-10 sm:py-12">
            <div className="absolute -right-12 -top-20 h-64 w-64 rounded-full border-[30px] border-white/10" />
            <div className="relative">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/80">
                TRINETRA Healthcare Intelligence
              </p>
              <h1 className="mt-4 max-w-4xl text-2xl font-bold sm:text-4xl">
                {name}
              </h1>
              <p className="mt-3 max-w-3xl text-sm leading-6 text-white/90">
                {address}
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                <span className="rounded-full bg-white/15 px-4 py-2 text-xs font-semibold">
                  {category}
                </span>
                {hasDistance && (
                  <span className="rounded-full bg-white/15 px-4 py-2 text-xs font-semibold">
                    {distance.toFixed(2)} km away
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Quick actions */}
          <div className="grid grid-cols-2 gap-3 border-b border-slate-100 p-5 sm:grid-cols-4 sm:px-8">
            {contact.phone && (
              <a
                href={`tel:${phoneHref}`}
                className="rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-center text-sm font-bold text-teal-800 transition hover:bg-teal-100"
              >
                Call Hospital
              </a>
            )}
            {contact.email && (
              <a
                href={`mailto:${contact.email}`}
                className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-center text-sm font-bold text-[#145b78] transition hover:bg-slate-50"
              >
                Send Email
              </a>
            )}
            {websiteUrl && (
              <a
                href={websiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-center text-sm font-bold text-[#145b78] transition hover:bg-slate-50"
              >
                Official Website ↗
              </a>
            )}
            <a
              href={directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-xl bg-[#145b78] px-4 py-3 text-center text-sm font-bold text-white transition hover:bg-[#10465f]"
            >
              Get Directions ↗
            </a>
          </div>

          <div className="space-y-10 p-5 sm:p-8">
            {/* Overview */}
            <section id="overview">
              <div className="mb-5">
                <p className="text-xs font-bold uppercase tracking-widest text-teal-700">
                  Hospital profile
                </p>
                <h2 className="mt-1 text-2xl font-bold text-[#173f5d]">
                  Overview
                </h2>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <InfoCard label="Facility name" value={name} />
                <InfoCard label="Facility category" value={category} />
                <InfoCard label="Address" value={address} />
                <InfoCard
                  label="Approximate distance"
                  value={hasDistance ? `${distance.toFixed(2)} km` : "Unavailable"}
                />
                <InfoCard
                  label="Geographic coordinates"
                  value={
                    hasCoordinates
                      ? `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`
                      : "Unavailable"
                  }
                />
                <InfoCard
                  label="Directory reference"
                  value={id}
                  description="Identifier from the current directory result."
                />
              </div>
            </section>

            {/* Contact */}
            <section id="contact">
              <div className="mb-5">
                <p className="text-xs font-bold uppercase tracking-widest text-teal-700">
                  Reach the facility
                </p>
                <h2 className="mt-1 text-2xl font-bold text-[#173f5d]">
                  Contact Information
                </h2>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {contact.phone ? (
                  <InfoCard label="Phone number" value={contact.phone} />
                ) : (
                  <UnavailableCard title="Phone number" />
                )}
                {contact.email ? (
                  <InfoCard label="Email address" value={contact.email} />
                ) : (
                  <UnavailableCard title="Email address" />
                )}
                {contact.website ? (
                  <InfoCard label="Website" value={contact.website} />
                ) : (
                  <UnavailableCard title="Website" />
                )}
                {contact.openingHours ? (
                  <InfoCard label="Opening hours" value={contact.openingHours} />
                ) : (
                  <UnavailableCard title="Opening hours" />
                )}
                <UnavailableCard title="Emergency contact number" />
                <UnavailableCard title="Ambulance contact number" />
              </div>
              <p className="mt-3 text-xs leading-5 text-slate-500">
                Contact details are displayed only when present in the available
                facility record. Confirm important details directly with the hospital.
              </p>
            </section>

            {/* Doctors */}
            <section id="doctors">
              <div className="mb-5">
                <p className="text-xs font-bold uppercase tracking-widest text-teal-700">
                  Medical professionals
                </p>
                <h2 className="mt-1 text-2xl font-bold text-[#173f5d]">
                  Doctors & Medical Team
                </h2>
                <p className="mt-2 text-sm text-slate-600">
                  Doctor information will appear here when verified hospital
                  records are available.
                </p>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <UnavailableCard title="Doctor names and profiles" />
                <UnavailableCard title="Doctor qualifications and specializations" />
                <UnavailableCard title="Consultation availability" />
                <UnavailableCard title="Appointment contact information" />
              </div>
            </section>

            {/* Departments */}
            <section id="departments">
              <div className="mb-5">
                <p className="text-xs font-bold uppercase tracking-widest text-teal-700">
                  Clinical services
                </p>
                <h2 className="mt-1 text-2xl font-bold text-[#173f5d]">
                  Departments & Specializations
                </h2>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <UnavailableCard title="Medical departments" />
                <UnavailableCard title="Specialty services" />
                <UnavailableCard title="Outpatient services (OPD)" />
              </div>
            </section>

            {/* Facilities */}
            <section id="facilities">
              <div className="mb-5">
                <p className="text-xs font-bold uppercase tracking-widest text-teal-700">
                  Infrastructure and care
                </p>
                <h2 className="mt-1 text-2xl font-bold text-[#173f5d]">
                  Hospital Facilities
                </h2>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <UnavailableCard title="Total bed capacity" />
                <UnavailableCard title="ICU and critical care" />
                <UnavailableCard title="Emergency and trauma care" />
                <UnavailableCard title="Diagnostic and laboratory services" />
                <UnavailableCard title="Ambulance services" />
                <UnavailableCard title="Blood bank" />
                <UnavailableCard title="Pharmacy" />
                <UnavailableCard title="Operation theatres" />
                <UnavailableCard title="Accreditation and certifications" />
              </div>
            </section>

            <HospitalOperationsSnapshot />

      <HospitalCareServices />

            {/* Location */}
            <section id="location">
              <div className="mb-5">
                <p className="text-xs font-bold uppercase tracking-widest text-teal-700">
                  Find this facility
                </p>
                <h2 className="mt-1 text-2xl font-bold text-[#173f5d]">
                  Hospital Location
                </h2>
              </div>

              {hasCoordinates ? (
                <>
                  <div className="w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-sm">
                    <iframe
                      title={`Interactive map showing ${name}`}
                      src={mapUrl}
                      className="block h-[70vh] min-h-[560px] max-h-[760px] w-full border-0"
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                      allowFullScreen
                    />
                  </div>
                  <p className="mt-3 text-xs text-slate-500">
                    Map data © OpenStreetMap contributors.
                  </p>
                </>
              ) : (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
                  <p className="text-lg font-semibold text-slate-700">
                    Exact map coordinates unavailable
                  </p>
                  <p className="mt-2 text-sm text-slate-500">
                    Search for this facility using its name and address.
                  </p>
                </div>
              )}

              <a
                href={directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex rounded-xl bg-[#145b78] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#10465f]"
              >
                Open Directions in Google Maps ↗
              </a>
            </section>

            {/* Data source */}
            <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
              <h2 className="font-bold text-amber-950">
                Information and verification
              </h2>
              <p className="mt-2 text-sm leading-6 text-amber-900">
                This profile currently uses the information passed from the
                TRINETRA facility directory and available mapped contact tags.
                Some fields may be missing, incomplete or outdated. Government
                directory integration is not currently active. Verify critical
                information directly with the healthcare facility.
              </p>
              <p className="mt-2 text-xs text-amber-800">
                Map and mapped contact information may originate from
                OpenStreetMap data accessed through LocationIQ.
              </p>
            </section>
          </div>
        </section>

        <footer className="mt-6 pb-5 text-center text-xs leading-5 text-slate-500">
          TRINETRA is an independent healthcare information platform.
          It is not an official government portal.
        </footer>
      </div>
    </main>
  );
}
