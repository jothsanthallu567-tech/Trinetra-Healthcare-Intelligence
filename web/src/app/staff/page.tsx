"use client";

import { useState } from "react";

type Result = { success?: boolean; message?: string; error?: string };

export default function StaffOperationsPage() {
  const [department, setDepartment] = useState("General Medicine");
  const [tokensWaiting, setTokensWaiting] = useState("0");
  const [waitingMinutes, setWaitingMinutes] = useState("0");
  const [currentToken, setCurrentToken] = useState("");
  const [totalBeds, setTotalBeds] = useState("0");
  const [occupiedBeds, setOccupiedBeds] = useState("0");
  const [totalIcuBeds, setTotalIcuBeds] = useState("0");
  const [occupiedIcuBeds, setOccupiedIcuBeds] = useState("0");
  const [equipment, setEquipment] = useState("");
  const [equipmentDepartment, setEquipmentDepartment] = useState("Laboratory");
  const [description, setDescription] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(action: string, extra: Record<string, string>) {
    setBusy(true);
    setMessage("");
    setError("");

    try {
      const response = await fetch("/api/hospital-operations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ action, ...extra }),
      });

      const data: Result = await response.json();
      if (!response.ok) throw new Error(data.error || "Update failed.");

      setMessage(data.message || "Update saved successfully.");
      if (action === "equipment") {
        setEquipment("");
        setDescription("");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save update.");
    } finally {
      setBusy(false);
    }
  }

  const inputClass = "mt-1 w-full rounded-xl border border-[#c7dce5] bg-white/95 px-4 py-3 text-sm text-[#173c55] outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100";
  const labelClass = "block text-sm font-semibold text-[#234b63]";

  return (
    <main className="min-h-screen bg-gradient-to-br from-[#eaf6fc] via-white to-[#e6f7ef] px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="mb-8">
          <p className="text-xs font-bold uppercase tracking-widest text-teal-700">TRINETRA · Healthcare Intelligence</p>
          <h1 className="mt-2 text-3xl font-extrabold text-[#153b5b] sm:text-4xl">Hospital Staff Operations</h1>
          <p className="mt-2 text-sm text-[#526d80]">Update patient queues, bed occupancy and equipment status for your hospital.</p>
        </header>

        <section className="mb-6 rounded-2xl border border-white bg-white/80 p-5 shadow-lg backdrop-blur-xl">
          <h2 className="font-bold text-[#153b5b]">Verified staff workspace</h2>
          <p className="mt-2 text-sm leading-6 text-[#61798a]">
            You are signed in through your individual TRINETRA account. Updates are automatically associated with the hospital assigned to your approved profile. You cannot select or change the hospital from this page.
          </p>
        </section>

        {message && <p role="status" className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-800">{message}</p>}
        {error && <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-800">{error}</p>}

        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-2xl border border-white bg-white/85 p-5 shadow-lg">
            <div className="mb-5 flex items-center gap-3">
              <span className="rounded-xl bg-blue-100 p-3 text-xl">🎫</span>
              <div>
                <h2 className="text-lg font-bold text-[#153b5b]">Queue and waiting time</h2>
                <p className="text-xs text-[#61798a]">Update during consultations or patient calls.</p>
              </div>
            </div>
            <form className="space-y-4" onSubmit={e => { e.preventDefault(); void submit("wait", { department, tokensWaiting, waitingMinutes, currentToken }); }}>
              <label className={labelClass}>Department
                <select className={inputClass} value={department} onChange={e => setDepartment(e.target.value)}>
                  {["General Medicine","Cardiology","Neurology","Orthopaedics","Paediatrics","Dermatology","Ophthalmology","ENT","Obstetrics and Gynaecology","General Surgery","Urology","Nephrology","Oncology","Pulmonology","Gastroenterology","Emergency","Laboratory","Other"].map(x => <option key={x}>{x}</option>)}
                </select>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className={labelClass}>Tokens waiting
                  <input className={inputClass} type="number" min="0" value={tokensWaiting} onChange={e => setTokensWaiting(e.target.value)} />
                </label>
                <label className={labelClass}>Estimated wait (minutes)
                  <input className={inputClass} type="number" min="0" max="10080" value={waitingMinutes} onChange={e => setWaitingMinutes(e.target.value)} />
                </label>
              </div>
              <label className={labelClass}>Currently serving token (optional)
                <input className={inputClass} value={currentToken} onChange={e => setCurrentToken(e.target.value)} placeholder="e.g. T-106" />
              </label>
              <button disabled={busy} className="w-full rounded-xl bg-[#176b91] px-5 py-3 font-bold text-white shadow-md transition hover:bg-[#125574] disabled:opacity-50">
                {busy ? "Saving..." : "Update queue information"}
              </button>
            </form>
          </section>

          <section className="rounded-2xl border border-white bg-white/85 p-5 shadow-lg">
            <div className="mb-5 flex items-center gap-3">
              <span className="rounded-xl bg-emerald-100 p-3 text-xl">🛏️</span>
              <div>
                <h2 className="text-lg font-bold text-[#153b5b]">Bed occupancy</h2>
                <p className="text-xs text-[#61798a]">Update general and ICU bed counts.</p>
              </div>
            </div>
            <form className="space-y-4" onSubmit={e => { e.preventDefault(); void submit("capacity", { totalBeds, occupiedBeds, totalIcuBeds, occupiedIcuBeds }); }}>
              <div className="grid grid-cols-2 gap-3">
                <label className={labelClass}>Total beds
                  <input className={inputClass} type="number" min="0" value={totalBeds} onChange={e => setTotalBeds(e.target.value)} />
                </label>
                <label className={labelClass}>Occupied beds
                  <input className={inputClass} type="number" min="0" value={occupiedBeds} onChange={e => setOccupiedBeds(e.target.value)} />
                </label>
                <label className={labelClass}>Total ICU beds
                  <input className={inputClass} type="number" min="0" value={totalIcuBeds} onChange={e => setTotalIcuBeds(e.target.value)} />
                </label>
                <label className={labelClass}>Occupied ICU beds
                  <input className={inputClass} type="number" min="0" value={occupiedIcuBeds} onChange={e => setOccupiedIcuBeds(e.target.value)} />
                </label>
              </div>
              <button disabled={busy} className="w-full rounded-xl bg-emerald-700 px-5 py-3 font-bold text-white shadow-md transition hover:bg-emerald-800 disabled:opacity-50">
                {busy ? "Saving..." : "Update bed availability"}
              </button>
            </form>
          </section>

          <section className="rounded-2xl border border-white bg-white/85 p-5 shadow-lg lg:col-span-2">
            <div className="mb-5 flex items-center gap-3">
              <span className="rounded-xl bg-amber-100 p-3 text-xl">🔧</span>
              <div>
                <h2 className="text-lg font-bold text-[#153b5b]">Report damaged equipment</h2>
                <p className="text-xs text-[#61798a]">Report laboratory, diagnostic or other hospital equipment problems.</p>
              </div>
            </div>
            <form className="grid gap-4 sm:grid-cols-2" onSubmit={e => { e.preventDefault(); void submit("equipment", { equipment, department: equipmentDepartment, description }); }}>
              <label className={labelClass}>Equipment name
                <input className={inputClass} required value={equipment} onChange={e => setEquipment(e.target.value)} placeholder="e.g. MRI scanner, CBC analyser" />
              </label>
              <label className={labelClass}>Department / location
                <select className={inputClass} value={equipmentDepartment} onChange={e => setEquipmentDepartment(e.target.value)}>
                  {["Laboratory","Radiology","Emergency","ICU","Operation Theatre","Pharmacy","Other"].map(x => <option key={x}>{x}</option>)}
                </select>
              </label>
              <label className={`${labelClass} sm:col-span-2`}>Describe the issue
                <textarea className={inputClass} required rows={3} maxLength={1000} value={description} onChange={e => setDescription(e.target.value)} placeholder="Describe the fault and any service affected." />
              </label>
              <button disabled={busy} className="rounded-xl bg-amber-600 px-5 py-3 font-bold text-white shadow-md transition hover:bg-amber-700 disabled:opacity-50 sm:col-span-2">
                {busy ? "Submitting..." : "Report equipment issue"}
              </button>
            </form>
          </section>
        </div>

        <p className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-5 text-amber-900">
          Operational updates are associated with your approved hospital assignment. Staff-reported waiting times, bed availability and equipment status should be checked by the hospital before being treated as authoritative.
        </p>
      </div>
    </main>
  );
}
