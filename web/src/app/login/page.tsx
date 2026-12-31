"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Role =
  | "Patient"
  | "Doctor"
  | "Nurse"
  | "Hospital Management"
  | "Healthcare Authority";

const professionalRoles: Record<string, string> = {
  Doctor: "doctor",
  Nurse: "nurse",
  "Hospital Management": "hospital_management",
  "Healthcare Authority": "healthcare_authority",
};

export default function LoginPage() {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [role, setRole] = useState<Role>("Patient");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [registrationStep, setRegistrationStep] = useState(1);

  const [message, setMessage] = useState("");

  useEffect(() => {
    const requestedRole = new URLSearchParams(window.location.search).get("role");
    const roleMap: Record<string, Role> = {
      patient: "Patient",
      doctor: "Doctor",
      nurse: "Nurse",
      "hospital management": "Hospital Management",
      hospital_management: "Hospital Management",
      hospital: "Hospital Management",
      healthcare_authority: "Healthcare Authority",
      "healthcare authority": "Healthcare Authority",
    };

    if (requestedRole) {
      const matchedRole = roleMap[requestedRole.trim().toLowerCase()];
      if (matchedRole) setRole(matchedRole);
    }
  }, []);


  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    if (mode === "register" && registrationStep === 1) {
      const fields = Array.from(
        event.currentTarget.querySelectorAll<HTMLInputElement>(
          '[data-registration-step="1"] input'
        )
      );

      for (const field of fields) {
        if (!field.checkValidity()) {
          field.reportValidity();
          return;
        }
      }

      setRegistrationStep(2);
      return;
    }

    const form = new FormData(event.currentTarget);
    const supabase = createClient();

    const email = String(form.get("email") ?? "").trim().toLowerCase();
    const password = String(form.get("password") ?? "");

    if (!email || !email.includes("@")) {
      setMessage("Please enter a valid email address.");
      return;
    }

    if (!password || password.length < 8) {
      setMessage("Password must contain at least 8 characters.");
      return;
    }

    if (mode === "register") {
      if (password !== form.get("confirmPassword")) {
        setMessage("Passwords do not match. Please try again.");
        return;
      }

      const fullName = String(form.get("fullName") ?? "").trim();
      const phone = String(form.get("mobile") ?? "").trim();

      if (!fullName || !phone) {
        setMessage("Please provide your full name and mobile number.");
        return;
      }

      const requestedRole = professionalRoles[role];

      const professionalDetails = requestedRole
        ? {
            hospital_name: String(form.get("hospitalName") ?? "").trim(),
            specialization: String(form.get("specialization") ?? "").trim(),
            qualification: String(form.get("qualification") ?? "").trim(),
            registration_number: String(form.get("registrationNumber") ?? "").trim(),
            experience_years: String(form.get("experienceYears") ?? "").trim(),
            additional_details: String(form.get("additionalDetails") ?? "").trim(),
          }
        : {};

      if (
        requestedRole &&
        (!professionalDetails.hospital_name ||
          !professionalDetails.qualification)
      ) {
        setMessage("Please enter your hospital name and qualification.");
        return;
      }

      if (
        requestedRole &&
        professionalDetails.experience_years &&
        (!/^\d+$/.test(professionalDetails.experience_years) ||
          Number(professionalDetails.experience_years) > 70)
      ) {
        setMessage("Please enter a valid number of years of experience.");
        return;
      }

      setMessage("Creating your TRINETRA account...");

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
            phone,
            requested_role: requestedRole ?? "patient",
            ...professionalDetails,
          },
        },
      });

      if (error) {
        setMessage(error.message);
        return;
      }

      if (requestedRole) {
        setMessage(
          "Your professional application has been submitted for TRINETRA Admin verification. Please verify your email if requested. Professional access will be available only after approval."
        );
        return;
      }

      if (!data.session) {
        setMessage(
          "Your account has been created. Please check your email to confirm your account, then sign in."
        );
        return;
      }

      window.location.assign("/services");
      return;
    }

    setMessage("Signing in securely...");

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setMessage(error.message);
      return;
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("full_name, role, approval_status")
      .eq("id", data.user.id)
      .single();

    if (profileError || !profile) {
      await supabase.auth.signOut();
      setMessage("Your account profile could not be verified. Please contact TRINETRA support.");
      return;
    }

    if (profile.approval_status === "pending") {
      await supabase.auth.signOut();
      setMessage("Your account is awaiting TRINETRA Admin approval. You will be able to sign in after verification.");
      return;
    }

    if (profile.approval_status !== "approved") {
      await supabase.auth.signOut();
      setMessage("Your account is not approved for access. Please contact TRINETRA support.");
      return;
    }

    let destination = "/services";

    if (profile.role === "admin") {
      destination = "/admin";
    } else if (
      ["doctor", "nurse", "hospital_management"].includes(profile.role)
    ) {
      destination = "/staff";
    } else if (profile.role === "healthcare_authority") {
      destination = "/services";
    } else if (profile.role !== "patient") {
      await supabase.auth.signOut();
      setMessage("Your account role is not recognized. Please contact TRINETRA support.");
      return;
    }

    const requestedDestination = new URLSearchParams(window.location.search).get("next");

    if (
      requestedDestination &&
      requestedDestination.startsWith("/") &&
      !requestedDestination.startsWith("//") &&
      !requestedDestination.startsWith("/login")
    ) {
      destination = requestedDestination;
    }

    window.location.assign(destination);
  }

  return (
    <main
      className="relative min-h-screen bg-cover bg-center bg-fixed px-4 py-6 sm:px-8"
      style={{
        backgroundImage:
          "linear-gradient(rgba(239, 248, 252, 0.78), rgba(239, 248, 252, 0.78)), url('/images/delhi.png')",
      }}
    >
      <header className="mx-auto flex max-w-7xl items-center justify-between">
        <div className="flex items-center gap-5 sm:gap-7">
          <Link href="/" aria-label="TRINETRA home">
            <img
              src="/brand/trinetra-logo.png"
              alt="TRINETRA"
              className="h-28 w-auto max-w-[300px] object-contain sm:h-32 sm:max-w-[350px] lg:h-36"
            />
          </Link>

          <div className="h-16 w-px bg-[#b8cbd5]/70 sm:h-20" />

          <img
            src="/brand/ministry-health-logo.svg"
            alt="Ministry of Health and Family Welfare"
            className="h-24 w-auto max-w-[180px] object-contain sm:h-28 sm:max-w-[220px] lg:h-32 lg:max-w-[250px]"
          />
        </div>

        <Link
          href="/"
          className="rounded-full border border-[#d7e6ef] bg-white px-5 py-2.5 text-sm font-semibold text-[#234c68] transition hover:bg-[#edf7fb]"
        >
          ← Back to Home
        </Link>
      </header>

      <section className="mx-auto mt-8 grid max-w-7xl grid-cols-1 items-stretch gap-6 lg:mt-12 lg:grid-cols-[1fr_1fr]">
        {/* Government health schemes slideshow */}
        <div className="trinetra-schemes-panel flex h-[700px] min-h-[700px] max-h-[700px] flex-col overflow-hidden">
          <div className="relative z-10">
            <span className="inline-flex rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold tracking-[0.16em] text-white/90">
              INDIA · PUBLIC HEALTH INITIATIVES
            </span>
            <h2 className="mt-6 text-3xl font-bold leading-tight text-white sm:text-4xl">
              Healthcare initiatives making a difference.
            </h2>
            <p className="mt-3 max-w-lg text-sm leading-6 text-white/75">
              Explore selected public health programmes and digital health
              initiatives in India.
            </p>
          </div>

          <div className="trinetra-scheme-stage relative h-[390px] min-h-[390px] max-h-[390px] overflow-hidden">
            <article className="trinetra-scheme-slide trinetra-scheme-slide-one overflow-y-auto">
              <div className="text-5xl" aria-hidden="true">🏥</div>
              <p className="mt-6 text-xs font-bold uppercase tracking-[0.18em] text-[#b9eee4]">
                Health assurance
              </p>
              <h3 className="mt-3 text-2xl font-bold text-white">
                Ayushman Bharat PM-JAY
              </h3>
              <p className="mt-4 text-sm leading-7 text-white/85">
                Provides eligible families health cover up to ₹5 lakh per
                family per year for specified secondary and tertiary
                hospitalisation at empanelled hospitals.
              </p>
              <a
                href="https://nha.gov.in/"
                target="_blank"
                rel="noreferrer"
                className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-white underline decoration-white/50 underline-offset-4 hover:decoration-white"
              >
                Visit National Health Authority ↗
              </a>
            </article>

            <article className="trinetra-scheme-slide trinetra-scheme-slide-two overflow-y-auto">
              <div className="text-5xl" aria-hidden="true">📱</div>
              <p className="mt-6 text-xs font-bold uppercase tracking-[0.18em] text-[#b9eee4]">
                Digital health ecosystem
              </p>
              <h3 className="mt-3 text-2xl font-bold text-white">
                Ayushman Bharat Digital Mission
              </h3>
              <p className="mt-4 text-sm leading-7 text-white/85">
                Supports India's digital health ecosystem through ABHA
                accounts and the linking and sharing of health records with
                consent.
              </p>
              <a
                href="https://abdm.gov.in/"
                target="_blank"
                rel="noreferrer"
                className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-white underline decoration-white/50 underline-offset-4 hover:decoration-white"
              >
                Visit ABDM official website ↗
              </a>
            </article>

            <article className="trinetra-scheme-slide trinetra-scheme-slide-three overflow-y-auto">
              <div className="text-5xl" aria-hidden="true">🩺</div>
              <p className="mt-6 text-xs font-bold uppercase tracking-[0.18em] text-[#b9eee4]">
                Health infrastructure
              </p>
              <h3 className="mt-3 text-2xl font-bold text-white">
                PM-Ayushman Bharat Health Infrastructure Mission
              </h3>
              <p className="mt-4 text-sm leading-7 text-white/85">
                Aims to strengthen public health infrastructure, disease
                surveillance and preparedness for public health emergencies.
              </p>
              <a
                href="https://mohfw.gov.in/"
                target="_blank"
                rel="noreferrer"
                className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-white underline decoration-white/50 underline-offset-4 hover:decoration-white"
              >
                Visit Ministry of Health ↗
              </a>
            </article>
          </div>

          <div className="relative z-10 mt-5 flex items-center justify-between border-t border-white/20 pt-5">
            <p className="text-xs text-white/65">
              Government programme information · Official links
            </p>
            <div className="flex gap-2" aria-hidden="true">
              <span className="h-2 w-2 rounded-full bg-white" />
              <span className="h-2 w-2 rounded-full bg-white/40" />
              <span className="h-2 w-2 rounded-full bg-white/40" />
            </div>
          </div>
        </div>

        {/* Login and registration panel */}
        <div className="trinetra-login-panel w-full max-w-xl justify-self-end flex items-center justify-center rounded-[28px] p-6 sm:p-10 lg:p-12">
          <div className="w-full max-w-md">

            <div className="mb-8">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#159b91]">
                Welcome to TRINETRA
              </p>
              <h2 className="mt-3 text-3xl font-bold text-[#163d5a]">
                {mode === "login" ? "Sign in to your account" : "Create your account"}
              </h2>
              <p className="mt-2 text-sm leading-6 text-[#71879a]">
                {mode === "login"
                  ? "Enter your details to access your healthcare workspace."
                  : "Register to get started with the TRINETRA platform."}
              </p>
            </div>

            {/* Mode selector */}
            <div className="mb-7 grid grid-cols-2 rounded-xl bg-[#f0f6f9] p-1.5">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setRegistrationStep(1);
                  setShowPassword(false);
                  setShowConfirmPassword(false);
                  setMessage("");
                }}
                className={`rounded-lg py-3 text-sm font-semibold transition ${
                  mode === "login"
                    ? "bg-white text-[#155779] shadow-sm"
                    : "text-[#7890a1] hover:text-[#155779]"
                }`}
              >
                Login
              </button>

              <button
                type="button"
                onClick={() => {
                  setMode("register");
                  setRegistrationStep(1);
                  setShowPassword(false);
                  setShowConfirmPassword(false);
                  setMessage("");
                }}
                className={`rounded-lg py-3 text-sm font-semibold transition ${
                  mode === "register"
                    ? "bg-white text-[#155779] shadow-sm"
                    : "text-[#7890a1] hover:text-[#155779]"
                }`}
              >
                Register
              </button>
            </div>

            <form data-trinetra-registration key={mode} onSubmit={handleSubmit} noValidate autoComplete="off" className="space-y-5">

              <div
                data-registration-step="1"
                className={mode === "register" && registrationStep === 2 ? "hidden" : "space-y-5"}
              >
              {mode === "register" && (
                <div>
                  <label className="mb-2 block text-sm font-semibold text-[#294c65]">
                    Full Name
                  </label>
                  <input
                    name="fullName"
                    type="text"
                    placeholder="Enter your full name"
                    required
                    className="w-full rounded-xl border border-[#dce8ef] bg-white px-4 py-3.5 text-sm text-[#24465e] outline-none transition placeholder:text-[#a2b2bf] focus:border-[#159b91] focus:ring-4 focus:ring-[#159b91]/10"
                  />
                </div>
              )}

              <div>
                <label className="mb-2 block text-sm font-semibold text-[#294c65]">
                  {mode === "login" ? "Email Address" : "Email Address"}
                </label>
                <input
                  name="email"
                  autoComplete="off"
                  type={mode === "login" ? "text" : "email"}
                  placeholder={
                    "Enter your email address"
                  }
                  required
                  className="w-full rounded-xl border border-[#dce8ef] bg-white px-4 py-3.5 text-sm text-[#24465e] outline-none transition placeholder:text-[#a2b2bf] focus:border-[#159b91] focus:ring-4 focus:ring-[#159b91]/10"
                />
              </div>

              {mode === "register" && (
                <div>
                  <label className="mb-2 block text-sm font-semibold text-[#294c65]">
                    Mobile Number
                  </label>
                  <input
                    name="mobile"
                    type="tel"
                    autoComplete="off" placeholder="+91 Enter 10-digit mobile number"
                    required
                    className="w-full rounded-xl border border-[#dce8ef] bg-white px-4 py-3.5 text-sm text-[#24465e] outline-none transition placeholder:text-[#a2b2bf] focus:border-[#159b91] focus:ring-4 focus:ring-[#159b91]/10"
                  />
                </div>
              )}

              <div>
                <label className="mb-2 block text-sm font-semibold text-[#294c65]">
                  Select Your Role
                </label>
                <select
                  value={role}
                  onChange={(event) => setRole(event.target.value as Role)}
                  className="w-full rounded-xl border border-[#dce8ef] bg-white px-4 py-3.5 text-sm text-[#24465e] outline-none transition focus:border-[#159b91] focus:ring-4 focus:ring-[#159b91]/10"
                >
                  <option>Patient</option>
                  <option>Doctor</option>
                  <option>Nurse</option>
                  <option>Hospital Management</option>
                  <option>Healthcare Authority</option>
                </select>
              </div>

              </div>

              {mode === "register" && registrationStep === 1 && (
                <button
                  type="button"
                  onClick={() => {
                    const formElement = document.querySelector<HTMLFormElement>(
                      'form[data-trinetra-registration]'
                    );
                    if (formElement) {
                      formElement.requestSubmit();
                    }
                  }}
                  className="w-full rounded-xl bg-gradient-to-r from-[#17658b] to-[#159b91] py-4 text-sm font-bold text-white shadow-lg"
                >
                  Next →
                </button>
              )}

              <div
                className={mode === "register" && registrationStep === 1 ? "hidden" : "space-y-5"}
              >
              {mode === "register" && role !== "Patient" && (
                <div className="space-y-5 rounded-xl border border-[#dce8ef] bg-white/70 p-4">
                  <p className="text-sm font-bold text-[#17658b]">
                    Professional Verification Details
                  </p>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-[#294c65]">Hospital / Institution Name</label>
                    <input name="hospitalName" required placeholder="Enter hospital or institution name" className="w-full rounded-xl border border-[#dce8ef] bg-white px-4 py-3.5 text-sm text-[#24465e] outline-none focus:border-[#159b91] focus:ring-4 focus:ring-[#159b91]/10" />
                  </div>

                  {(role === "Doctor" || role === "Nurse") && (
                    <div>
                      <label className="mb-2 block text-sm font-semibold text-[#294c65]">Specialization / Department</label>
                      <input name="specialization" placeholder="e.g. Cardiology, General Nursing" className="w-full rounded-xl border border-[#dce8ef] bg-white px-4 py-3.5 text-sm text-[#24465e] outline-none focus:border-[#159b91] focus:ring-4 focus:ring-[#159b91]/10" />
                    </div>
                  )}

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-[#294c65]">Qualification</label>
                    <input name="qualification" required placeholder="Enter your professional qualification" className="w-full rounded-xl border border-[#dce8ef] bg-white px-4 py-3.5 text-sm text-[#24465e] outline-none focus:border-[#159b91] focus:ring-4 focus:ring-[#159b91]/10" />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-[#294c65]">Professional Registration Number</label>
                    <input name="registrationNumber" placeholder="Enter council / registration number" className="w-full rounded-xl border border-[#dce8ef] bg-white px-4 py-3.5 text-sm text-[#24465e] outline-none focus:border-[#159b91] focus:ring-4 focus:ring-[#159b91]/10" />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-[#294c65]">Years of Experience</label>
                    <input name="experienceYears" type="number" min="0" max="70" placeholder="e.g. 5" className="w-full rounded-xl border border-[#dce8ef] bg-white px-4 py-3.5 text-sm text-[#24465e] outline-none focus:border-[#159b91] focus:ring-4 focus:ring-[#159b91]/10" />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-[#294c65]">Additional Information</label>
                    <textarea name="additionalDetails" rows={3} placeholder="Other relevant details (optional)" className="w-full rounded-xl border border-[#dce8ef] bg-white px-4 py-3.5 text-sm text-[#24465e] outline-none focus:border-[#159b91] focus:ring-4 focus:ring-[#159b91]/10" />
                  </div>

                  <p className="text-xs leading-5 text-[#71879a]">
                    Your application will be reviewed by TRINETRA Admin. These details do not grant access until your application is approved.
                  </p>
                </div>
              )}

              <div>
                <label className="mb-2 block text-sm font-semibold text-[#294c65]">
                  Password
                </label>
                <div className="relative">
                  <input
                    name="password"
                    autoComplete="new-password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    minLength={8}
                    required
                    className="w-full rounded-xl border border-[#dce8ef] bg-white px-4 py-3.5 pr-12 text-sm text-[#24465e] outline-none transition placeholder:text-[#a2b2bf] focus:border-[#159b91] focus:ring-4 focus:ring-[#159b91]/10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-[#168b91]"
                  >
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      {showPassword ? (
                        <>
                          <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z" />
                          <circle cx="12" cy="12" r="3" />
                        </>
                      ) : (
                        <>
                          <path d="M3 3l18 18" />
                          <path d="M10.6 6.2A10.8 10.8 0 0 1 12 6c6.5 0 10 6 10 6a15.5 15.5 0 0 1-3.1 3.8" />
                          <path d="M6.2 6.2C3.5 8 2 12 2 12s3.5 6 10 6c1.2 0 2.3-.2 3.3-.6" />
                        </>
                      )}
                    </svg>
                  </button>
                </div>
              </div>

              {mode === "register" && (
                <div>
                  <label className="mb-2 block text-sm font-semibold text-[#294c65]">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <input
                      name="confirmPassword"
                      autoComplete="new-password"
                      type={showConfirmPassword ? "text" : "password"}
                      placeholder="Re-enter your password"
                      minLength={8}
                      required
                      className="w-full rounded-xl border border-[#dce8ef] bg-white px-4 py-3.5 pr-12 text-sm text-[#24465e] outline-none transition placeholder:text-[#a2b2bf] focus:border-[#159b91] focus:ring-4 focus:ring-[#159b91]/10"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setShowConfirmPassword(!showConfirmPassword)
                      }
                      aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-[#168b91]"
                    >
                      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                        {showConfirmPassword ? (
                          <>
                            <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z" />
                            <circle cx="12" cy="12" r="3" />
                          </>
                        ) : (
                          <>
                            <path d="M3 3l18 18" />
                            <path d="M10.6 6.2A10.8 10.8 0 0 1 12 6c6.5 0 10 6 10 6a15.5 15.5 0 0 1-3.1 3.8" />
                            <path d="M6.2 6.2C3.5 8 2 12 2 12s3.5 6 10 6c1.2 0 2.3-.2 3.3-.6" />
                          </>
                        )}
                      </svg>
                    </button>
                  </div>
                </div>
              )}

              </div>

              {mode === "login" && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={async () => {
                      const emailInput = document.querySelector<HTMLInputElement>('input[name="email"]');
                      const recoveryEmail = emailInput?.value.trim();

                      if (!recoveryEmail || !recoveryEmail.includes("@")) {
                        setMessage("Enter your email address first to receive a password reset link.");
                        return;
                      }

                      const { error } = await createClient().auth.resetPasswordForEmail(
                        recoveryEmail,
                        { redirectTo: `${window.location.origin}/login` }
                      );

                      setMessage(
                        error
                          ? error.message
                          : "If an account exists for this email, a password reset link has been sent."
                      );
                    }}
                    className="text-sm font-semibold text-[#168b91] hover:underline"
                  >
                    Forgot Password?
                  </button>
                </div>
              )}

              {mode === "register" && registrationStep === 2 && (
                <button
                  type="button"
                  onClick={() => {
                    setRegistrationStep(1);
                    setMessage("");
                  }}
                  className="w-full rounded-xl border border-[#cbdde7] bg-white py-3 text-sm font-bold text-[#17658b] hover:bg-[#f0f7fa]"
                >
                  ← Back
                </button>
              )}

              {message && (
                <div
                  role="status"
                  className="rounded-xl border border-[#cce9e5] bg-[#effaf8] px-4 py-3 text-sm leading-6 text-[#176e68]"
                >
                  {message}
                </div>
              )}

              {(mode === "login" || registrationStep === 2) && (
              <button
                type="submit"
                className="w-full rounded-xl bg-gradient-to-r from-[#17658b] to-[#159b91] py-4 text-sm font-bold tracking-wide text-white shadow-lg shadow-[#167c8a]/15 transition hover:-translate-y-0.5 hover:shadow-xl"
              >
                {mode === "login" ? "Sign In" : "Create Account"}
                <span className="ml-2">→</span>
              </button>
              )}
            </form>

            <p className="trinetra-login-disclaimer mt-7 text-center text-xs leading-6">
              By continuing, you acknowledge that TRINETRA is a healthcare
              intelligence platform. Access to healthcare services and
              information may depend on your role and permissions.
            </p>

          </div>
        </div>
      </section>

      <footer className="trinetra-login-footer mx-auto mt-7 max-w-6xl text-center text-xs">
        © 2026 TRINETRA Healthcare Intelligence.
        All rights reserved.
      </footer>
    </main>
  );
}
