"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Hospital = {
  id: string;
  hospital_code: string;
  name: string;
  city: string;
  state: string;
};

type Application = {
  id: string;
  full_name: string;
  phone: string;
  requested_role: string;
  hospital_name: string;
  specialization?: string;
  qualification?: string;
  registration_number?: string;
  experience_years?: number;
  additional_details?: string;
  status: string;
  created_at: string;
};

export default function AdminPage() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [selected, setSelected] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [tab, setTab] = useState<"applications" | "hospitals" | "maintenance">("applications");

const [maintenanceEnabled, setMaintenanceEnabled] = useState(false);
  const [maintenanceUntil, setMaintenanceUntil] = useState("");
  const [maintenanceMessage, setMaintenanceMessage] = useState(
    "We are performing scheduled maintenance to improve our services."
  );
  const [maintenanceSaving, setMaintenanceSaving] = useState(false);

  const [form, setForm] = useState({
    name: "",
    hospitalCode: "",
    address: "",
    city: "",
    district: "",
    state: "Telangana",
    hospitalType: "Government",
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [applicationResponse, hospitalResponse, maintenanceResponse] = await Promise.all([
        fetch("/api/admin/applications", { cache: "no-store" }),
        fetch("/api/admin/hospitals", { cache: "no-store" }),
        fetch("/api/admin/maintenance", { cache: "no-store" }),
      ]);

      const applicationData = await applicationResponse.json();
      const hospitalData = await hospitalResponse.json();
      const maintenanceData = await maintenanceResponse.json();

      if (!applicationResponse.ok) {
        throw new Error(applicationData.error || "Could not load applications.");
      }

      if (!hospitalResponse.ok) {
        throw new Error(hospitalData.error || "Could not load hospitals.");
      }

      setApplications(applicationData.applications || []);
      setHospitals(hospitalData.hospitals || []);
      if (!maintenanceResponse.ok) {
        throw new Error(maintenanceData.error || "Could not load maintenance settings.");
      }
      const settings = maintenanceData.settings;
      setMaintenanceEnabled(settings.maintenance_enabled === true);
      setMaintenanceMessage(settings.maintenance_message || "");
      setMaintenanceUntil(settings.maintenance_until
        ? new Date(settings.maintenance_until).toISOString().slice(0, 16)
        : "");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Dashboard loading failed.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function review(
    applicationId: string,
    decision: "approved" | "rejected"
  ) {
    setMessage("");
    setError("");

    const application = applications.find(item => item.id === applicationId);
    const hospitalId = selected[applicationId] || null;

    if (
      decision === "approved" &&
      application?.requested_role !== "healthcare_authority" &&
      !hospitalId
    ) {
      setError("Select a registered hospital before approving this application.");
      return;
    }

    if (
      decision === "approved" &&
      application?.requested_role === "healthcare_authority" &&
      hospitalId
    ) {
      setError("Healthcare authorities do not require a hospital assignment.");
      return;
    }

    const response = await fetch("/api/admin/applications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        applicationId,
        decision,
        hospitalId,
        notes: notes[applicationId] || "",
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      setError(data.error || "Application review failed.");
      return;
    }

    setMessage(`Application ${decision} successfully.`);
    await load();
  }

  async function addHospital(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");

    const response = await fetch("/api/admin/hospitals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });

    const data = await response.json();

    if (!response.ok) {
      setError(data.error || "Hospital registration failed.");
      return;
    }

    setForm({
      name: "",
      hospitalCode: "",
      address: "",
      city: "",
      district: "",
      state: "Telangana",
      hospitalType: "Government",
    });

    setMessage("Hospital registered successfully.");
    await load();
  }

  async function logout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    window.location.href = "/login";
  }

  const pending = applications.filter(
    application => application.status === "pending"
  );

  return (
    <main className="min-h-screen bg-gradient-to-br from-[#edf7fa] via-white to-[#eff8f2] px-4 py-8 sm:px-8 admin-glass-bg">
      <div className="mx-auto max-w-7xl">

        <header className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-white bg-white/90 p-6 shadow-md">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-teal-700">
              TRINETRA · Healthcare Intelligence
            </p>
            <h1 className="mt-2 text-3xl font-extrabold text-[#153b5b]">
              TRINETRA Admin Dashboard
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              Central administration, professional verification and hospital management.
            </p>
          </div>

          <button
            onClick={logout}
            className="rounded-xl border border-slate-300 px-5 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50"
          >
            Sign out
          </button>
        </header>

        <section className="mt-6 grid gap-4 sm:grid-cols-3">
          <article className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Pending applications</p>
            <p className="mt-2 text-3xl font-extrabold text-blue-800">
              {pending.length}
            </p>
          </article>

          <article className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Registered hospitals</p>
            <p className="mt-2 text-3xl font-extrabold text-emerald-800">
              {hospitals.length}
            </p>
          </article>

          <article className="rounded-2xl border border-teal-100 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Total applications</p>
            <p className="mt-2 text-3xl font-extrabold text-teal-800">
              {applications.length}
            </p>
          </article>
        </section>

        <nav className="mt-7 flex flex-wrap gap-3">
          <button
            onClick={() => setTab("applications")}
            className={`rounded-xl px-5 py-3 text-sm font-bold ${
              tab === "applications"
                ? "bg-[#155c78] text-white"
                : "border border-slate-200 bg-white text-slate-700"
            }`}
          >
            Professional Applications
          </button>

          <button
            onClick={() => setTab("hospitals")}
            className={`rounded-xl px-5 py-3 text-sm font-bold ${
              tab === "hospitals"
                ? "bg-[#155c78] text-white"
                : "border border-slate-200 bg-white text-slate-700"
            }`}
          >
            Hospital Registry
          </button>

          <button
            onClick={() => setTab("maintenance")}
            className={`rounded-xl px-5 py-3 text-sm font-bold ${
              tab === "maintenance"
                ? "bg-[#155c78] text-white"
                : "border border-slate-200 bg-white text-slate-700"
            }`}
          >
            Maintenance Mode
          </button>

          <button
            onClick={() => void load()}
            className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-700"
          >
            Refresh
          </button>
        </nav>

        {message && (
          <p className="mt-5 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">
            {message}
          </p>
        )}

        {error && (
          <p className="mt-5 rounded-xl bg-rose-50 p-4 text-sm text-rose-800">
            {error}
          </p>
        )}

        {loading ? (
          <p className="py-12 text-center text-slate-500">
            Loading TRINETRA Admin...
          </p>
        
) : tab === "maintenance" ? (
          <section className="mt-6 rounded-3xl border border-white bg-white/90 p-6 shadow-lg backdrop-blur-xl sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-extrabold text-[#153b5b]">Website Maintenance Mode</h2>
                <p className="mt-2 text-sm text-slate-600">Temporarily restrict TRINETRA services while maintenance is in progress.</p>
              </div>
              <span className={`rounded-full px-4 py-2 text-sm font-bold ${maintenanceEnabled ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-800"}`}>
                {maintenanceEnabled ? "Maintenance Active" : "Services Online"}
              </span>
            </div>

            <div className="mt-7 rounded-2xl border border-slate-200 bg-slate-50 p-5">
              <label className="flex cursor-pointer items-center gap-3 text-base font-bold text-[#153b5b]">
                <input type="checkbox" checked={maintenanceEnabled}
                  onChange={event => setMaintenanceEnabled(event.target.checked)}
                  className="h-5 w-5 accent-teal-700" />
                Enable Maintenance Mode
              </label>
              <p className="mt-2 text-sm text-slate-600">Non-admin users will be blocked from website services while this is enabled.</p>
            </div>

            <div className="mt-5 space-y-4">
              <div>
                <label className="mb-2 block text-sm font-bold text-[#153b5b]">Estimated completion date and time</label>
                <input type="datetime-local" value={maintenanceUntil}
                  onChange={event => setMaintenanceUntil(event.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-800" />
              </div>
              <div>
                <label className="mb-2 block text-sm font-bold text-[#153b5b]">Maintenance message for users</label>
                <textarea value={maintenanceMessage}
                  onChange={event => setMaintenanceMessage(event.target.value)}
                  maxLength={500} rows={4}
                  className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-800" />
              </div>
              <button disabled={maintenanceSaving}
                onClick={async () => {
                  setMaintenanceSaving(true);
                  setError("");
                  setMessage("");
                  try {
                    const response = await fetch("/api/admin/maintenance", {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        enabled: maintenanceEnabled,
                        maintenanceUntil: maintenanceUntil ? new Date(maintenanceUntil).toISOString() : null,
                        message: maintenanceMessage
                      })
                    });
                    const data = await response.json();
                    if (!response.ok) throw new Error(data.error || "Could not save maintenance settings.");
                    setMessage(maintenanceEnabled
                      ? "Maintenance mode enabled."
                      : "Maintenance mode disabled. TRINETRA services are available again.");
                  } catch (e) {
                    setError(e instanceof Error ? e.message : "Could not save maintenance settings.");
                  } finally {
                    setMaintenanceSaving(false);
                  }
                }}
                className={`w-full rounded-xl px-5 py-3 font-bold text-white disabled:opacity-60 ${maintenanceEnabled ? "bg-rose-700 hover:bg-rose-800" : "bg-emerald-700 hover:bg-emerald-800"}`}>
                {maintenanceSaving ? "Saving..." : maintenanceEnabled ? "Save and Enable Maintenance" : "Save and Disable Maintenance"}
              </button>
            </div>
          </section>
        ) : tab === "applications" ? (
          <section className="mt-6 space-y-5">
            <h2 className="text-xl font-extrabold text-[#153b5b]">
              Professional verification queue
            </h2>

            {applications.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-500">
                No professional applications have been submitted.
              </div>
            ) : (
              applications.map(application => (
                <article
                  key={application.id}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                >
                  <div className="flex flex-wrap justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-bold text-[#153b5b]">
                        {application.full_name}
                      </h3>
                      <p className="mt-1 text-sm capitalize text-slate-600">
                        {application.requested_role.replaceAll("_", " ")}
                      </p>
                      <p className="mt-1 text-sm text-slate-500">
                        {application.phone} · {application.hospital_name}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        Applied: {new Date(application.created_at).toLocaleString()}
                      </p>
                    </div>

                    <span className="h-fit rounded-full bg-amber-50 px-3 py-1 text-xs font-bold capitalize text-amber-800">
                      {application.status}
                    </span>
                  </div>

                  <div className="mt-4 grid gap-3 text-sm text-slate-600 sm:grid-cols-2">
                    {application.specialization && (
                      <p>Specialization: {application.specialization}</p>
                    )}
                    {application.qualification && (
                      <p>Qualification: {application.qualification}</p>
                    )}
                    {application.registration_number && (
                      <p>Registration number: {application.registration_number}</p>
                    )}
                    {application.experience_years !== undefined && (
                      <p>Experience: {application.experience_years} years</p>
                    )}
                    {application.additional_details && (
                      <p className="sm:col-span-2">
                        Additional details: {application.additional_details}
                      </p>
                    )}
                  </div>

                  {application.status === "pending" && (
                    <div className="mt-5 space-y-3 border-t border-slate-100 pt-5">

                      {application.requested_role !== "healthcare_authority" && (
                        <select
                          value={selected[application.id] || ""}
                          onChange={event =>
                            setSelected(previous => ({
                              ...previous,
                              [application.id]: event.target.value,
                            }))
                          }
                          className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm"
                        >
                          <option value="">Assign registered hospital</option>
                          {hospitals.map(hospital => (
                            <option key={hospital.id} value={hospital.id}>
                              {hospital.name} — {hospital.city}, {hospital.state}
                            </option>
                          ))}
                        </select>
                      )}

                      <textarea
                        value={notes[application.id] || ""}
                        onChange={event =>
                          setNotes(previous => ({
                            ...previous,
                            [application.id]: event.target.value,
                          }))
                        }
                        placeholder="Admin review notes (optional)"
                        className="w-full rounded-xl border border-slate-300 p-3 text-sm"
                        rows={2}
                      />

                      <div className="flex flex-wrap gap-3">
                        <button
                          onClick={() => void review(application.id, "approved")}
                          className="rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-800"
                        >
                          Approve application
                        </button>

                        <button
                          onClick={() => void review(application.id, "rejected")}
                          className="rounded-xl bg-rose-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-rose-800"
                        >
                          Reject application
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              ))
            )}
          </section>
        ) : (
          <section className="mt-6 grid gap-6 lg:grid-cols-2">

            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="text-xl font-extrabold text-[#153b5b]">
                Register a hospital
              </h2>

              <form onSubmit={addHospital} className="mt-5 space-y-3">
                {([
                  ["name", "Hospital name"],
                  ["hospitalCode", "Unique hospital code"],
                  ["address", "Full address"],
                  ["city", "City"],
                  ["district", "District"],
                  ["state", "State"],
                ] as const).map(([key, placeholder]) => (
                  <input
                    key={key}
                    required={["name", "hospitalCode", "address", "city", "state"].includes(key)}
                    value={form[key]}
                    onChange={event =>
                      setForm(previous => ({
                        ...previous,
                        [key]: event.target.value,
                      }))
                    }
                    placeholder={placeholder}
                    className="w-full rounded-xl border border-slate-300 p-3 text-sm"
                  />
                ))}

                <select
                  value={form.hospitalType}
                  onChange={event =>
                    setForm(previous => ({
                      ...previous,
                      hospitalType: event.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-slate-300 p-3 text-sm"
                >
                  <option>Government</option>
                  <option>Private</option>
                  <option>Medical College</option>
                  <option>Healthcare Facility</option>
                </select>

                <button
                  type="submit"
                  className="w-full rounded-xl bg-[#155c78] px-5 py-3 font-bold text-white hover:bg-[#10475e]"
                >
                  Register hospital
                </button>
              </form>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="text-xl font-extrabold text-[#153b5b]">
                Registered hospitals
              </h2>

              <div className="mt-5 space-y-3">
                {hospitals.map(hospital => (
                  <article
                    key={hospital.id}
                    className="rounded-xl border border-slate-200 p-4"
                  >
                    <h3 className="font-bold text-[#153b5b]">
                      {hospital.name}
                    </h3>
                    <p className="mt-1 text-sm text-slate-500">
                      {hospital.hospital_code}
                    </p>
                    <p className="text-sm text-slate-500">
                      {hospital.city}, {hospital.state}
                    </p>
                  </article>
                ))}

                {hospitals.length === 0 && (
                  <p className="text-sm text-slate-500">
                    No hospitals registered yet. Add your first hospital using the form.
                  </p>
                )}
              </div>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
