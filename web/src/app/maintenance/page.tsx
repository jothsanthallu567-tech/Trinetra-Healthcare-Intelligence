
"use client";

import { useEffect, useState } from "react";

type MaintenanceStatus = {
  maintenance_enabled: boolean;
  maintenance_until: string | null;
  maintenance_message: string;
};

export default function MaintenancePage() {
  const [status, setStatus] = useState<MaintenanceStatus | null>(null);

  useEffect(() => {
    let active = true;

    async function refresh() {
      try {
        const response = await fetch("/api/maintenance", { cache: "no-store" });
        if (!response.ok) return;
        const data = await response.json();
        if (active) setStatus(data);
        if (data.maintenance_enabled === false && active) {
          window.location.href = "/";
        }
      } catch {}
    }

    void refresh();
    const interval = window.setInterval(refresh, 30000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, []);

  const estimated = status?.maintenance_until
    ? new Date(status.maintenance_until).toLocaleString("en-IN", {
        dateStyle: "long",
        timeStyle: "short",
      })
    : "To be announced";

  return (
    <main className="admin-glass-bg flex min-h-screen items-center justify-center px-5 py-12">
      <section className="w-full max-w-2xl rounded-3xl border border-white/80 bg-white/90 p-8 text-center shadow-2xl backdrop-blur-xl sm:p-12">
        <img
          src="/brand/trinetra-logo.png"
          alt="TRINETRA Healthcare Intelligence"
          className="mx-auto mb-8 w-56 max-w-full"
        />
        <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-teal-50 text-teal-700">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-10 w-10">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v3m0 12v3M3 12h3m12 0h3M5.64 5.64l2.12 2.12m8.48 8.48 2.12 2.12m0-12.72-2.12 2.12m-8.48 8.48-2.12 2.12" />
            <circle cx="12" cy="12" r="4" />
          </svg>
        </div>
        <p className="text-xs font-bold uppercase tracking-[0.25em] text-teal-700">
          Healthcare Intelligence
        </p>
        <h1 className="mt-3 text-3xl font-extrabold text-[#153b5b] sm:text-4xl">
          We’ll be back soon!
        </h1>
        <h2 className="mt-3 text-xl font-bold text-slate-700">
          TRINETRA is Under Maintenance
        </h2>
        <p className="mx-auto mt-5 max-w-lg leading-7 text-slate-600">
          {status?.maintenance_message ||
            "We are currently performing scheduled maintenance to improve our services."}
        </p>
        <p className="mt-3 text-sm text-slate-500">
          Sorry for the inconvenience. Thank you for your patience.
        </p>
        <div className="mt-8 rounded-2xl border border-teal-100 bg-teal-50/80 p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-teal-800">
            Estimated service restoration
          </p>
          <p className="mt-2 text-lg font-extrabold text-[#153b5b]">
            {estimated}
          </p>
        </div>
        <p className="mt-7 text-xs text-slate-400">
          TRINETRA · Healthcare Intelligence
        </p>
      </section>
    </main>
  );
}
