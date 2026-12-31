"use client";

import { useEffect, useState } from "react";

type Wait = {
  id: string;
  department: string;
  tokensWaiting: number;
  waitingMinutes: number;
  currentToken: string;
  updatedAt: string;
};

type Capacity = {
  totalBeds: number;
  occupiedBeds: number;
  totalIcuBeds: number;
  occupiedIcuBeds: number;
  updatedAt: string;
};

type Equipment = {
  id: string;
  equipment: string;
  department: string;
  description: string;
  status: string;
  reportedAt: string;
};

export default function HospitalOperationsSnapshot() {
  const [waits, setWaits] = useState<Wait[]>([]);
  const [capacity, setCapacity] = useState<Capacity | null>(null);
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const hospitalId = window.location.pathname.split("/").filter(Boolean).at(-1);
    if (!hospitalId) {
      setLoading(false);
      return;
    }

    let active = true;

    async function load() {
      try {
        const response = await fetch(
          `/api/hospital-operations?hospitalId=${encodeURIComponent(hospitalId!)}`,
          { cache: "no-store" }
        );
        if (!response.ok) throw new Error("Unable to retrieve current hospital updates.");
        const data = await response.json();

        if (active) {
          setWaits(data.waits || []);
          setCapacity(data.capacity || null);
          setEquipment(data.equipment || []);
          setError("");
        }
      } catch {
        if (active) setError("Current operational information is temporarily unavailable.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();
    const timer = window.setInterval(load, 30000);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  const formatTime = (value: string) =>
    new Date(value).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });

  return (
    <section className="my-10 rounded-3xl border border-[#cce5ed] bg-gradient-to-br from-white via-[#f0f9fd] to-[#effaf4] p-5 shadow-lg sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-teal-700">TRINETRA · Live operations</p>
          <h2 className="mt-2 text-2xl font-extrabold text-[#153b5b]">Queue, beds & equipment status</h2>
          <p className="mt-1 text-sm text-[#597487]">Latest information reported by hospital staff.</p>
        </div>
        <span className="rounded-full border border-teal-200 bg-white px-3 py-1.5 text-xs font-bold text-teal-800">Refreshes every 30 seconds</span>
      </div>

      {loading ? (
        <p className="py-8 text-sm text-[#597487]">Loading hospital operations...</p>
      ) : error ? (
        <p className="mt-5 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">{error}</p>
      ) : (
        <>
          <h3 className="mb-3 mt-7 font-bold text-[#153b5b]">Department-wise waiting times</h3>
          {waits.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[#bfd8e3] bg-white/80 p-5 text-sm text-[#597487]">No staff-reported queue updates are available yet.</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {waits.map(item => (
                <article key={item.id} className="rounded-2xl border border-[#d7e8ed] bg-white p-4 shadow-sm">
                  <h4 className="font-bold text-[#153b5b]">{item.department}</h4>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <div className="rounded-xl bg-[#eaf5fc] p-3">
                      <p className="text-2xl font-extrabold text-[#176b91]">{item.tokensWaiting}</p>
                      <p className="text-xs text-[#587286]">Tokens waiting</p>
                    </div>
                    <div className="rounded-xl bg-[#eaf7ef] p-3">
                      <p className="text-2xl font-extrabold text-emerald-800">{item.waitingMinutes} min</p>
                      <p className="text-xs text-[#587286]">Estimated wait</p>
                    </div>
                  </div>
                  {item.currentToken && <p className="mt-3 text-sm text-[#466276]">Currently serving: <strong>{item.currentToken}</strong></p>}
                  <p className="mt-2 text-xs text-[#718899]">Staff update: {formatTime(item.updatedAt)}</p>
                </article>
              ))}
            </div>
          )}

          <h3 className="mb-3 mt-7 font-bold text-[#153b5b]">Bed availability</h3>
          {capacity ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-[#d7e8ed] bg-white p-4">
                <p className="text-sm font-semibold text-[#466276]">General beds</p>
                <p className="mt-2 text-2xl font-extrabold text-[#176b91]">{Math.max(0, capacity.totalBeds - capacity.occupiedBeds)} available</p>
                <p className="text-xs text-[#718899]">{capacity.occupiedBeds} occupied of {capacity.totalBeds}</p>
              </div>
              <div className="rounded-2xl border border-[#d7e8ed] bg-white p-4">
                <p className="text-sm font-semibold text-[#466276]">ICU beds</p>
                <p className="mt-2 text-2xl font-extrabold text-emerald-800">{Math.max(0, capacity.totalIcuBeds - capacity.occupiedIcuBeds)} available</p>
                <p className="text-xs text-[#718899]">{capacity.occupiedIcuBeds} occupied of {capacity.totalIcuBeds}</p>
              </div>
              <p className="text-xs text-[#718899] sm:col-span-2">Last updated: {formatTime(capacity.updatedAt)}</p>
            </div>
          ) : (
            <p className="rounded-xl border border-dashed border-[#bfd8e3] bg-white/80 p-5 text-sm text-[#597487]">No bed availability update has been submitted.</p>
          )}

          <h3 className="mb-3 mt-7 font-bold text-[#153b5b]">Equipment and service alerts</h3>
          {equipment.filter(item => item.status === "Reported").length === 0 ? (
            <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">No active staff-reported equipment issues.</p>
          ) : (
            <div className="space-y-3">
              {equipment.filter(item => item.status === "Reported").map(item => (
                <article key={item.id} className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                  <p className="font-bold text-amber-950">{item.equipment} · {item.department}</p>
                  <p className="mt-1 text-sm text-amber-900">{item.description}</p>
                  <p className="mt-2 text-xs text-amber-800">Reported: {formatTime(item.reportedAt)} · Availability requires confirmation</p>
                </article>
              ))}
            </div>
          )}
        </>
      )}

      <p className="mt-6 border-t border-[#d6e8ec] pt-4 text-xs leading-5 text-[#718899]">
        Information is staff-reported, not independently verified. Queue and bed availability can change quickly. Confirm urgent or emergency care directly with the hospital before travelling.
      </p>
    </section>
  );
}
