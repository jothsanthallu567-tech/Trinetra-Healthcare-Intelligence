"use client";

import { useMemo, useState } from "react";

const departments = [
  "General Medicine",
  "Cardiology",
  "Neurology",
  "Orthopaedics",
  "Paediatrics",
  "Dermatology",
  "Ophthalmology",
  "ENT",
  "Obstetrics and Gynaecology",
  "General Surgery",
  "Urology",
  "Nephrology",
  "Oncology",
  "Pulmonology",
  "Gastroenterology",
  "Psychiatry",
  "Dentistry",
  "Physiotherapy",
];

const diagnostics = [
  "Laboratory and Blood Tests",
  "X-Ray",
  "Ultrasound",
  "CT Scan",
  "MRI Scan",
  "ECG",
  "Echocardiography",
  "Endoscopy",
  "Mammography",
  "Pathology",
];

const emergencyServices = [
  "24/7 Emergency Department",
  "Intensive Care Unit (ICU)",
  "Cardiac Care Unit (CCU)",
  "Trauma Care",
  "Ambulance Services",
  "Blood Bank",
  "Emergency Surgery",
  "Neonatal Intensive Care (NICU)",
];

const statusLabel = "Availability not verified";

export default function HospitalCareServices() {
  const [departmentSearch, setDepartmentSearch] = useState("");
  const [diagnosticSearch, setDiagnosticSearch] = useState("");
  const [doctorSearch, setDoctorSearch] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const filteredDepartments = useMemo(
    () =>
      departments.filter((item) =>
        item.toLowerCase().includes(departmentSearch.toLowerCase())
      ),
    [departmentSearch]
  );

  const filteredDiagnostics = useMemo(
    () =>
      diagnostics.filter((item) =>
        item.toLowerCase().includes(diagnosticSearch.toLowerCase())
      ),
    [diagnosticSearch]
  );

  const filteredDoctors = useMemo(
    () =>
      departments.filter((item) =>
        item.toLowerCase().includes(doctorSearch.toLowerCase())
      ),
    [doctorSearch]
  );

  async function handleAppointment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    const form = event.currentTarget;
    const formData = new FormData(form);

    const payload = {
      hospitalId: window.location.pathname.split("/").filter(Boolean).at(-1),
      patientName: String(formData.get("patientName") || "").trim(),
      mobile: String(formData.get("mobile") || "").trim(),
      department: String(formData.get("department") || ""),
      preferredDate: String(formData.get("preferredDate") || ""),
      preferredTime: String(formData.get("preferredTime") || ""),
      notes: String(formData.get("notes") || "").trim(),
    };

    setSubmitting(true);

    try {
      const response = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to submit appointment request.");
      }

      setMessage(
        `Appointment request submitted successfully. Your request ID is ${result.requestId}. This is a request only; the hospital has not confirmed your appointment.`
      );
      form.reset();
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  const sectionTitle = "text-xl font-bold text-[#173f5d]";
  const searchClass =
    "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100";

  return (
    <div className="space-y-7">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <div className="mb-5">
          <p className="text-xs font-bold uppercase tracking-widest text-teal-700">
            Hospital care directory
          </p>
          <h2 className={`${sectionTitle} mt-1`}>
            Medical Departments & Specializations
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Explore departments and medical specializations. These are
            searchable directory categories, not confirmation that this
            facility provides each service.
          </p>
        </div>

        <input
          aria-label="Search medical departments"
          className={searchClass}
          placeholder="Search departments or specializations..."
          value={departmentSearch}
          onChange={(event) => setDepartmentSearch(event.target.value)}
        />

        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filteredDepartments.map((item) => (
            <div
              key={item}
              className="rounded-xl border border-slate-200 bg-slate-50 p-4"
            >
              <p className="font-semibold text-slate-800">{item}</p>
              <p className="mt-2 text-xs font-medium text-amber-700">
                {statusLabel}
              </p>
            </div>
          ))}
          {filteredDepartments.length === 0 && (
            <p className="text-sm text-slate-500">
              No matching departments found.
            </p>
          )}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <h2 className={sectionTitle}>Diagnostic Services</h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Search common diagnostic and investigation categories. Actual
          availability, equipment and service timings must be confirmed
          directly with the facility.
        </p>

        <input
          aria-label="Search diagnostic services"
          className={`${searchClass} mt-5`}
          placeholder="Search diagnostic services..."
          value={diagnosticSearch}
          onChange={(event) => setDiagnosticSearch(event.target.value)}
        />

        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filteredDiagnostics.map((item) => (
            <div
              key={item}
              className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 p-4"
            >
              <span className="text-sm font-semibold text-slate-800">
                {item}
              </span>
              <span className="shrink-0 rounded-full bg-amber-50 px-2 py-1 text-[10px] font-semibold text-amber-800">
                Unverified
              </span>
            </div>
          ))}
          {filteredDiagnostics.length === 0 && (
            <p className="text-sm text-slate-500">
              No matching diagnostic services found.
            </p>
          )}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <h2 className={sectionTitle}>
          Emergency & Critical-Care Services
        </h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Important emergency-care categories. Their presence at this hospital
          has not yet been independently verified.
        </p>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {emergencyServices.map((item) => (
            <div
              key={item}
              className="rounded-xl border border-rose-100 bg-rose-50/50 p-4"
            >
              <p className="text-sm font-semibold text-slate-800">{item}</p>
              <p className="mt-2 text-xs font-semibold text-rose-700">
                Availability unverified
              </p>
            </div>
          ))}
        </div>
        <p className="mt-4 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-900">
          For a medical emergency, contact local emergency services or the
          hospital directly. Do not rely on this unverified directory for
          emergency availability.
        </p>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <p className="text-xs font-bold uppercase tracking-widest text-teal-700">
          Doctor & appointment system
        </p>
        <h2 className={`${sectionTitle} mt-1`}>
          Hospital-wise Doctor Directory
        </h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Search by medical specialization. Verified doctor names,
          qualifications, profiles and consultation schedules will appear
          here when hospital-wise doctor data becomes available.
        </p>

        <input
          aria-label="Search doctors by specialization"
          className={`${searchClass} mt-5`}
          placeholder="Search doctor specialization..."
          value={doctorSearch}
          onChange={(event) => setDoctorSearch(event.target.value)}
        />

        <div className="mt-4 flex flex-wrap gap-2">
          {filteredDoctors.map((item) => (
            <span
              key={item}
              className="rounded-full border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700"
            >
              {item}
            </span>
          ))}
        </div>

        <div className="mt-5 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-center">
          <p className="font-semibold text-slate-700">
            No verified doctor profiles available yet
          </p>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            Doctor names, registration details, qualifications, experience
            and appointment schedules will be displayed after verified
            hospital records are connected.
          </p>
        </div>
      </section>

      <section className="rounded-2xl border border-teal-100 bg-gradient-to-br from-white to-teal-50/60 p-5 shadow-sm sm:p-7">
        <p className="text-xs font-bold uppercase tracking-widest text-teal-700">
          Patient services
        </p>
        <h2 className={`${sectionTitle} mt-1`}>
          Appointment Request
        </h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Submit your preferred appointment details to create a request. The hospital must contact you to confirm availability.
        </p>

        <form onSubmit={handleAppointment} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-semibold text-slate-700">
              Patient name
              <input
                required
                name="patientName"
                autoComplete="name"
                placeholder="Enter patient name"
                className={`${searchClass} mt-2`}
              />
            </label>

            <label className="block text-sm font-semibold text-slate-700">
              Mobile number
              <input
                required
                name="mobile"
                type="tel"
                inputMode="numeric"
                pattern="[0-9+() -]{8,16}"
                autoComplete="tel"
                placeholder="Enter contact number"
                className={`${searchClass} mt-2`}
              />
            </label>

            <label className="block text-sm font-semibold text-slate-700">
              Department
              <select
                required
                name="department"
                defaultValue=""
                className={`${searchClass} mt-2`}
              >
                <option value="" disabled>
                  Select a department
                </option>
                {departments.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-sm font-semibold text-slate-700">
              Preferred date
              <input
                required
                name="preferredDate"
                type="date"
                min={new Date().toISOString().split("T")[0]}
                className={`${searchClass} mt-2`}
              />
            </label>

            <label className="block text-sm font-semibold text-slate-700 sm:col-span-2">
              Preferred time
              <select
                required
                name="preferredTime"
                defaultValue=""
                className={`${searchClass} mt-2`}
              >
                <option value="" disabled>
                  Select preferred time
                </option>
                <option>Morning</option>
                <option>Afternoon</option>
                <option>Evening</option>
              </select>
            </label>
          </div>

          <label className="block text-sm font-semibold text-slate-700">
            Additional information (optional)
            <textarea
              name="notes"
              rows={3}
              placeholder="Enter any additional appointment information"
              className={`${searchClass} mt-2 resize-y`}
            />
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-[#145b78] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#10465f] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? "Submitting Request..." : "Submit Appointment Request"}
          </button>

          {message && (
            <p
              role="status"
              className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900"
            >
              {message}
            </p>
          )}
        </form>
      </section>
    </div>
  );
}
