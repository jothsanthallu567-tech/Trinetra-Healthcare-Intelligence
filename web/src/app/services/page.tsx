"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

const services = [
  {
    icon: "🏥",
    title: "Find Hospitals",
    description: "Discover hospitals, healthcare centres and medical facilities.",
    category: "Healthcare",
    tag: "Facility Directory",
    href: "/hospitals",
  },
  {
    icon: "🩺",
    title: "Doctor Information",
    description: "Explore medical specialties and available healthcare professionals.",
    category: "Healthcare",
    tag: "Professional Services",
    href: "#service-information",
  },
  {
    icon: "📅",
    title: "Appointments",
    description: "Access appointment booking and patient scheduling services.",
    category: "Patient Services",
    tag: "Patient Access",
    href: "#service-information",
  },
  {
    icon: "📋",
    title: "Patient Services",
    description: "Explore patient support, medical documentation and care services.",
    category: "Patient Services",
    tag: "Citizen Service",
    href: "#service-information",
  },
  {
    icon: "🧪",
    title: "Diagnostic Services",
    description: "Find information about laboratory and diagnostic facilities.",
    category: "Healthcare",
    tag: "Medical Facilities",
    href: "#service-information",
  },
  {
    icon: "💊",
    title: "Medicine Information",
    description: "Access medicine-related information and healthcare resources.",
    category: "Health Information",
    tag: "Public Information",
    href: "#service-information",
  },
  {
    icon: "🛡️",
    title: "Health Schemes",
    description: "Explore public healthcare schemes and eligibility information.",
    category: "Health Information",
    tag: "Citizen Information",
    href: "#service-information",
  },
  {
    icon: "🤖",
    title: "TRINETRA AI Assistance",
    description: "Explore AI-assisted healthcare insights and platform guidance.",
    category: "Digital Services",
    tag: "AI Assistance",
    href: "#service-information",
  },
  {
    icon: "📢",
    title: "Report a Healthcare Issue",
    description: "Access the proposed public healthcare feedback and reporting service.",
    category: "Digital Services",
    tag: "Public Support",
    href: "#service-information",
  },
];

const categories = [
  "All Services",
  "Healthcare",
  "Patient Services",
  "Health Information",
  "Digital Services",
];

export default function ServicesPage() {
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All Services");

  const filteredServices = useMemo(() => {
    const query = search.toLowerCase().trim();

    return services.filter((service) => {
      const matchesCategory =
        activeCategory === "All Services" ||
        service.category === activeCategory;

      const matchesSearch =
        !query ||
        service.title.toLowerCase().includes(query) ||
        service.description.toLowerCase().includes(query) ||
        service.category.toLowerCase().includes(query);

      return matchesCategory && matchesSearch;
    });
  }, [search, activeCategory]);

  return (
    <main
      className="min-h-screen text-[#23384b]"
      style={{
        backgroundImage:
          "linear-gradient(rgba(255,255,255,0.68), rgba(255,255,255,0.68)), url('/images/hospital.png')",
        backgroundAttachment: "fixed",
        backgroundPosition: "center",
        backgroundSize: "cover",
        backgroundRepeat: "no-repeat",
      }}
    >
      {/* Public information strip */}
      <div className="bg-[#153b5b] text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-5 py-2 text-xs sm:text-sm">
          <p>TRINETRA | Healthcare Intelligence</p>
          <div className="flex flex-wrap items-center gap-4">
            <a href="#main-content" className="underline underline-offset-4">
              Skip to main content
            </a>
            <span>Accessible Healthcare Information</span>
            <span>English</span>
          </div>
        </div>
      </div>

      {/* Main brand header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-5 px-5 py-5">
          <Link href="/" className="flex items-center gap-4">
            <img
              src="/brand/trinetra-logo.png"
              alt="TRINETRA Healthcare Intelligence"
              className="h-24 w-auto max-w-[340px] object-contain sm:h-28 sm:max-w-[380px] lg:h-32"
            />
            <img
              src="/brand/ministry-health-logo.svg"
              alt="Ministry of Health and Family Welfare"
              className="h-20 w-auto max-w-[150px] object-contain sm:h-24 sm:max-w-[180px] lg:h-28 lg:max-w-[200px]"
            />
            <div className="hidden border-l border-slate-200 pl-4 sm:block">
              <p className="text-sm font-bold text-[#153b5b]">
                DIGITAL HEALTHCARE SERVICES
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Citizen Access Portal
              </p>
            </div>
          </Link>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/"
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-[#153b5b] hover:bg-slate-50"
            >
              Home
            </Link>
            <a
              href="#services"
              className="rounded-lg bg-[#087c78] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#066b68]"
            >
              Explore Services
            </a>
          </div>
        </div>
      </header>

      {/* Navigation */}
      <nav className="border-b border-slate-200 bg-[#eaf2f7]">
        <div className="mx-auto flex max-w-7xl flex-wrap gap-x-8 gap-y-3 px-5 py-3 text-sm font-semibold text-[#153b5b]">
          <Link href="/" className="hover:text-[#087c78]">Home</Link>
          <a href="#services" className="hover:text-[#087c78]">Citizen Services</a>
          <a href="#categories" className="hover:text-[#087c78]">Service Categories</a>
          <a href="#announcements" className="hover:text-[#087c78]">Announcements</a>
          <a href="#help" className="hover:text-[#087c78]">Help and Support</a>
        </div>
      </nav>

      {/* Breadcrumb */}
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-5 py-3 text-sm text-slate-500">
          <Link href="/" className="text-[#087c78] hover:underline">Home</Link>
          <span className="mx-2">/</span>
          <span className="font-semibold text-[#153b5b]">Citizen Services</span>
        </div>
      </div>

      {/* Hero */}
      <section className="border-b border-[#d8e8ed] bg-gradient-to-r from-[#e5f2f8] to-[#eaf8f2]">
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-5 py-12 md:grid-cols-[1.5fr_0.8fr] md:py-16">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.16em] text-[#087c78]">
              Citizen Healthcare Access
            </p>
            <h1 className="mt-3 text-3xl font-bold leading-tight text-[#153b5b] sm:text-4xl lg:text-5xl">
              Healthcare services,
              <br />
              connected in one place.
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-slate-600">
              Explore healthcare facilities, patient services, health
              information and digital healthcare resources through the
              TRINETRA platform.
            </p>
            <a
              href="#services"
              className="mt-7 inline-flex rounded-lg bg-[#087c78] px-6 py-3 font-semibold text-white shadow-sm hover:bg-[#066b68]"
            >
              Browse all services →
            </a>
          </div>

          <div className="rounded-2xl border border-white bg-white/75 p-6 shadow-sm backdrop-blur">
            <p className="text-sm font-bold text-[#153b5b]">
              HEALTHCARE SERVICE DESK
            </p>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Find the right healthcare information and services using the
              directory below.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-[#edf6fb] p-4">
                <p className="text-2xl font-bold text-[#087c78]">09</p>
                <p className="mt-1 text-xs text-slate-600">Service options</p>
              </div>
              <div className="rounded-xl bg-[#eff8f1] p-4">
                <p className="text-2xl font-bold text-[#25804d]">04</p>
                <p className="mt-1 text-xs text-slate-600">Service categories</p>
              </div>
            </div>
            <p className="mt-4 text-xs leading-5 text-slate-500">
              Service availability depends on future integrations and
              participating healthcare providers.
            </p>
          </div>
        </div>
      </section>

      {/* Main services */}
      <section id="main-content" className="mx-auto max-w-7xl px-5 py-12">
        <div id="services" className="scroll-mt-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm font-bold uppercase tracking-wider text-[#087c78]">
                Digital Service Directory
              </p>
              <h2 className="mt-2 text-2xl font-bold text-[#153b5b] sm:text-3xl">
                Citizen and Healthcare Services
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Search and explore available service information.
              </p>
            </div>
            <p className="text-sm font-semibold text-slate-500">
              {filteredServices.length} services found
            </p>
          </div>

          {/* Search */}
          <div className="mt-7 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <label
              htmlFor="service-search"
              className="mb-2 block text-sm font-bold text-[#153b5b]"
            >
              Search healthcare services
            </label>
            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                id="service-search"
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search hospitals, appointments, patient services..."
                className="min-h-12 flex-1 rounded-lg border border-slate-300 bg-white px-4 text-sm text-slate-800 outline-none focus:border-[#087c78] focus:ring-2 focus:ring-[#087c78]/20"
              />
              <button
                onClick={() => {
                  setSearch("");
                  setActiveCategory("All Services");
                }}
                className="rounded-lg border border-slate-300 px-5 py-3 text-sm font-semibold text-[#153b5b] hover:bg-slate-50"
              >
                Clear search
              </button>
            </div>
          </div>

          {/* Category filters */}
          <div id="categories" className="mt-7 flex scroll-mt-6 flex-wrap gap-2">
            {categories.map((category) => (
              <button
                key={category}
                onClick={() => setActiveCategory(category)}
                className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${
                  activeCategory === category
                    ? "border-[#087c78] bg-[#087c78] text-white"
                    : "border-slate-300 bg-white text-[#153b5b] hover:border-[#087c78] hover:bg-[#edf8f6]"
                }`}
              >
                {category}
              </button>
            ))}
          </div>

          {/* Service cards */}
          <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredServices.map((service) => (
              <article
                key={service.title}
                className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-[#a8d9d2] hover:shadow-lg"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-[#eaf5f8] text-3xl">
                    {service.icon}
                  </div>
                  <span className="rounded-full bg-[#eff8f1] px-3 py-1 text-xs font-semibold text-[#28724b]">
                    {service.tag}
                  </span>
                </div>
                <h3 className="mt-5 text-lg font-bold text-[#153b5b]">
                  {service.title}
                </h3>
                <p className="mt-2 flex-1 text-sm leading-6 text-slate-600">
                  {service.description}
                </p>
                <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-[#087c78]">
                  {service.category}
                </p>
                <a
                  href={service.href}
                  className="mt-5 inline-flex items-center gap-2 border-t border-slate-100 pt-4 text-sm font-bold text-[#087c78] group-hover:text-[#075e5b]"
                >
                  Explore service <span aria-hidden="true">→</span>
                </a>
              </article>
            ))}
          </div>

          {filteredServices.length === 0 && (
            <div className="mt-7 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <p className="text-lg font-bold text-[#153b5b]">
                No matching services found
              </p>
              <p className="mt-2 text-sm text-slate-500">
                Try another search term or select a different category.
              </p>
              <button
                onClick={() => {
                  setSearch("");
                  setActiveCategory("All Services");
                }}
                className="mt-5 rounded-lg bg-[#087c78] px-5 py-2.5 text-sm font-semibold text-white"
              >
                Show all services
              </button>
            </div>
          )}
        </div>

        {/* Announcements */}
        <section id="announcements" className="mt-16 scroll-mt-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold uppercase tracking-wider text-[#087c78]">
                Public Information
              </p>
              <h2 className="mt-2 text-2xl font-bold text-[#153b5b]">
                Announcements and Updates
              </h2>
            </div>
            <span className="rounded-full bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800">
              Platform information
            </span>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-3">
            <article className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-bold uppercase text-[#087c78]">
                Platform update
              </p>
              <h3 className="mt-3 font-bold text-[#153b5b]">
                Healthcare directory development
              </h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                TRINETRA is preparing a searchable healthcare facility
                directory.
              </p>
            </article>
            <article className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-bold uppercase text-[#087c78]">
                Citizen information
              </p>
              <h3 className="mt-3 font-bold text-[#153b5b]">
                Healthcare information access
              </h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Explore healthcare information and public service resources
                through the platform.
              </p>
            </article>
            <article className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-bold uppercase text-[#087c78]">
                AI transparency
              </p>
              <h3 className="mt-3 font-bold text-[#153b5b]">
                Responsible AI assistance
              </h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                AI-generated insights are advisory and must be interpreted
                with appropriate professional judgement.
              </p>
            </article>
          </div>
        </section>

        {/* Service information */}
        <section
          id="service-information"
          className="mt-12 rounded-2xl border border-[#c8e8d2] bg-[#e5f6e9]/95 p-6 shadow-sm backdrop-blur-sm sm:p-8"
        >
          <h2 className="text-xl font-bold text-[#174d38]">
            About TRINETRA Services
          </h2>
          <p className="mt-3 max-w-4xl text-base font-medium leading-8 text-[#355b45] sm:text-lg">
            TRINETRA is an independently developed healthcare intelligence
            platform. Some services shown on this page are currently
            informational or planned for future integration. Actual
            appointments, medical records, hospital availability and
            government scheme eligibility will only be displayed when
            supported by authorised data sources and integrations.
          </p>
        </section>

        {/* Help */}
        <section id="help" className="mt-12 rounded-2xl border border-[#c7dff2] bg-[#e5f1fc]/95 p-7 text-[#153b5b] shadow-sm backdrop-blur-sm">
          <h2 className="text-2xl font-bold text-[#123b63]">Need help accessing services?</h2>
          <p className="mt-2 max-w-2xl text-base font-medium leading-7 text-[#234d73]">
            Contact the TRINETRA platform support team for assistance with
            platform navigation and service information.
          </p>
          <Link
            href="/"
            className="mt-5 inline-flex rounded-lg bg-[#153b5b] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#24577f]"
          >
            Return to homepage
          </Link>
        </section>
      </section>

      {/* Footer */}
      <footer className="bg-[#102b43] text-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-10 md:grid-cols-3">
          <div>
            <img
              src="/brand/trinetra-logo.png"
              alt="TRINETRA"
              className="h-16 w-auto max-w-[230px] object-contain sm:h-20 sm:max-w-[260px]"
            />
            <p className="mt-4 max-w-sm text-sm leading-6 text-blue-100">
              See beyond. Predict better. Care smarter.
            </p>
          </div>
          <div>
            <h3 className="font-bold">Quick Links</h3>
            <div className="mt-4 flex flex-col gap-3 text-sm text-blue-100">
              <Link href="/" className="hover:text-white">Home</Link>
              <a href="#services" className="hover:text-white">Citizen Services</a>
              <a href="#announcements" className="hover:text-white">Announcements</a>
              <a href="#help" className="hover:text-white">Help and Support</a>
            </div>
          </div>
          <div>
            <h3 className="font-bold">Platform Information</h3>
            <p className="mt-4 text-sm leading-6 text-blue-100">
              TRINETRA is an independent healthcare intelligence platform
              and is not an official government department website.
            </p>
          </div>
        </div>
        <div className="border-t border-white/15 px-5 py-4 text-center text-xs text-blue-100">
          © 2026 TRINETRA Healthcare Intelligence. All rights reserved.
        </div>
      </footer>
    </main>
  );
}
