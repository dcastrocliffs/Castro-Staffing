"use client";

import { useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

const SKILLS = [
  "Restoration/Demo",
  "Drywall",
  "Painting",
  "Flooring",
  "General Labor",
  "Cleaning",
  "Roofing",
  "Warehouse/Forklift",
  "Manufacturing/Assembly",
  "Landscaping",
  "Food Service/Hospitality",
  "Other",
];

export default function ApplyPage() {
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);

  function toggleSkill(skill: string) {
    setSelectedSkills((prev) =>
      prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    const form = e.target as HTMLFormElement;
    const data = new FormData(form);

    const { error } = await supabase.from("worker_applications").insert({
      full_name: data.get("name"),
      phone: data.get("phone"),
      email: data.get("email") || null,
      city: data.get("city"),
      zip_code: data.get("zip"),
      experience_level: data.get("experience"),
      skills: selectedSkills,
      has_transportation: data.get("transportation") === "Yes",
      work_authorized: data.get("work_authorized") === "Yes",
      can_pass_drug_screen: data.get("drug_screen") === "Yes",
      availability: data.get("availability"),
      notes: data.get("notes") || null,
    });

    setSubmitting(false);
    if (error) {
      alert("Something went wrong. Please try again or call us directly.");
      console.error(error);
      return;
    }
    setSubmitted(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (submitted) {
    return (
      <>
        <Nav />
        <div className="min-h-screen flex items-center justify-center px-8">
          <div className="text-center max-w-lg">
            <div className="text-6xl mb-6">✅</div>
            <h1 className="font-display text-[clamp(2rem,4vw,3rem)] leading-[1.15] mb-4">
              Application Received!
            </h1>
            <p className="text-[1.05rem] leading-[1.7] text-gray-200 mb-10">
              Thanks for applying to Castro Staffing. Dennis will review your
              application and reach out within 24–48 hours. Keep your phone
              handy!
            </p>
            <Link
              href="/"
              className="bg-amber text-navy py-4 px-8 rounded-lg font-body text-[0.95rem] font-bold no-underline inline-flex items-center gap-2 hover:translate-y-[-2px] hover:shadow-[0_8px_30px_rgba(245,166,35,0.3)] transition-all"
            >
              ← Back to Home
            </Link>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Nav />

      {/* HEADER */}
      <section className="pt-32 pb-12 px-8 max-sm:pt-28 max-sm:px-5">
        <div className="max-w-[700px] mx-auto text-center">
          <div className="text-[0.72rem] font-bold tracking-[0.18em] uppercase text-amber mb-3">
            Join Our Team
          </div>
          <h1 className="font-display text-[clamp(2rem,4vw,3rem)] leading-[1.15] mb-4">
            Apply for Work
          </h1>
          <p className="text-[1.05rem] leading-[1.7] text-gray-200">
            Fill out the form below and we&apos;ll get back to you within 24–48
            hours. Multiple industries, flexible schedules, competitive pay.
          </p>
        </div>
      </section>

      {/* FORM */}
      <section className="pb-24 px-8 max-sm:px-5">
        <form
          onSubmit={handleSubmit}
          className="max-w-[700px] mx-auto flex flex-col gap-6"
        >
          {/* Full Name */}
          <FormField label="Full Name" required>
            <input
              type="text"
              name="name"
              required
              placeholder="Your full name"
              className={inputClass}
            />
          </FormField>

          {/* Phone + Email */}
          <div className="grid grid-cols-2 gap-4 max-sm:grid-cols-1">
            <FormField label="Phone Number" required>
              <input
                type="tel"
                name="phone"
                required
                placeholder="(555) 555-5555"
                className={inputClass}
              />
            </FormField>
            <FormField label="Email" optional>
              <input
                type="email"
                name="email"
                placeholder="your@email.com"
                className={inputClass}
              />
            </FormField>
          </div>

          {/* City + Zip */}
          <div className="grid grid-cols-2 gap-4 max-sm:grid-cols-1">
            <FormField label="City" required>
              <input
                type="text"
                name="city"
                required
                placeholder="Greenville"
                className={inputClass}
              />
            </FormField>
            <FormField label="Zip Code" required>
              <input
                type="text"
                name="zip"
                required
                placeholder="29601"
                className={inputClass}
              />
            </FormField>
          </div>

          {/* Experience */}
          <FormField label="Experience Level" required>
            <select name="experience" required className={inputClass}>
              <option value="">Select experience level</option>
              <option value="none">No experience</option>
              <option value="1-2_years">1–2 years</option>
              <option value="3-5_years">3–5 years</option>
              <option value="5+_years">5+ years</option>
            </select>
          </FormField>

          {/* Skills */}
          <FormField label="Skills" hint="Select all that apply" required>
            <div className="grid grid-cols-3 gap-3 max-sm:grid-cols-2">
              {SKILLS.map((skill) => (
                <label
                  key={skill}
                  className={`flex items-center gap-2.5 py-3 px-4 rounded-lg border cursor-pointer transition-all text-[0.85rem] ${
                    selectedSkills.includes(skill)
                      ? "bg-amber/10 border-amber/30 text-amber"
                      : "bg-navy border-white/8 text-gray-200 hover:border-white/15"
                  }`}
                >
                  <input
                    type="checkbox"
                    name="skills"
                    value={skill}
                    checked={selectedSkills.includes(skill)}
                    onChange={() => toggleSkill(skill)}
                    className="sr-only"
                  />
                  <div
                    className={`w-4 h-4 rounded border-2 flex items-center justify-center shrink-0 ${
                      selectedSkills.includes(skill)
                        ? "bg-amber border-amber"
                        : "border-gray-400"
                    }`}
                  >
                    {selectedSkills.includes(skill) && (
                      <svg
                        viewBox="0 0 12 12"
                        className="w-2.5 h-2.5 fill-navy"
                      >
                        <path d="M10.28 2.28L4.5 8.06 1.72 5.28a.75.75 0 00-1.06 1.06l3.5 3.5a.75.75 0 001.06 0l6.5-6.5a.75.75 0 00-1.06-1.06z" />
                      </svg>
                    )}
                  </div>
                  {skill}
                </label>
              ))}
            </div>
          </FormField>

          {/* Yes/No questions */}
          <div className="grid grid-cols-3 gap-4 max-sm:grid-cols-1">
            <YesNoField name="transportation" label="Reliable transportation?" />
            <YesNoField name="work_authorized" label="Authorized to work in the US?" />
            <YesNoField name="drug_screen" label="Can pass a drug screening?" />
          </div>

          {/* Availability */}
          <FormField label="Availability" required>
            <select name="availability" required className={inputClass}>
              <option value="">When can you start?</option>
              <option value="immediately">Immediately</option>
              <option value="1_week">Within 1 week</option>
              <option value="2_weeks">Within 2 weeks</option>
            </select>
          </FormField>

          {/* Notes */}
          <FormField label="Anything else we should know?" optional>
            <textarea
              name="notes"
              placeholder="Certifications, schedule preferences, relevant experience..."
              className={`${inputClass} min-h-[120px] resize-y`}
            />
          </FormField>

          {/* Submit */}
          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-amber text-navy py-4 px-8 border-none rounded-lg font-body text-[1rem] font-bold cursor-pointer hover:translate-y-[-2px] hover:shadow-[0_8px_30px_rgba(245,166,35,0.3)] transition-all mt-2 disabled:opacity-60 disabled:cursor-not-allowed disabled:translate-y-0 disabled:shadow-none"
          >
            {submitting ? "Submitting..." : "Submit Application →"}
          </button>
        </form>
      </section>

      {/* FOOTER */}
      <footer className="bg-navy border-t border-white/5 py-12 px-8 text-center">
        <p className="text-gray-600 text-[0.8rem]">
          &copy; 2026 Castro Staffing LLC. All rights reserved. Greenville,
          South Carolina.
        </p>
      </footer>
    </>
  );
}

/* ---- Shared components ---- */

const inputClass =
  "w-full bg-navy border border-white/8 rounded-lg py-3.5 px-4 text-white font-body text-[0.9rem] focus:outline-none focus:border-amber transition-colors";

function Nav() {
  return (
    <nav className="fixed top-0 left-0 right-0 z-100 flex items-center justify-between py-5 px-8 bg-navy/85 backdrop-blur-[20px] border-b border-amber/8">
      <Link
        href="/"
        className="font-body font-extrabold text-[1.15rem] tracking-[0.12em] uppercase text-white no-underline"
      >
        Castro <span className="text-amber">Staffing</span>
      </Link>
      <div className="flex gap-6 items-center">
        <Link
          href="/"
          className="text-gray-200 no-underline text-[0.85rem] font-medium tracking-[0.04em] hover:text-amber transition-colors"
        >
          Home
        </Link>
        <Link
          href="/#contact"
          className="bg-amber text-navy! px-5 py-2.5 rounded-md font-bold text-[0.85rem] no-underline hover:translate-y-[-1px] hover:shadow-[0_4px_20px_rgba(245,166,35,0.35)] transition-all"
        >
          Request Workers
        </Link>
      </div>
    </nav>
  );
}

function FormField({
  label,
  required,
  optional,
  hint,
  children,
}: {
  label: string;
  required?: boolean;
  optional?: boolean;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label className="text-[0.85rem] font-semibold text-gray-200">
        {label}
        {required && <span className="text-amber ml-1">*</span>}
        {optional && (
          <span className="text-gray-400 font-normal ml-1.5 text-[0.75rem]">
            (optional)
          </span>
        )}
        {hint && (
          <span className="text-gray-400 font-normal ml-1.5 text-[0.75rem]">
            — {hint}
          </span>
        )}
      </label>
      {children}
    </div>
  );
}

function YesNoField({ name, label }: { name: string; label: string }) {
  const [value, setValue] = useState("");
  return (
    <FormField label={label} required>
      <div className="flex gap-3">
        {["Yes", "No"].map((opt) => (
          <label
            key={opt}
            className={`flex-1 text-center py-3 rounded-lg border cursor-pointer transition-all text-[0.9rem] font-medium ${
              value === opt
                ? opt === "Yes"
                  ? "bg-green/10 border-green/30 text-green"
                  : "bg-red-500/10 border-red-500/30 text-red-400"
                : "bg-navy border-white/8 text-gray-200 hover:border-white/15"
            }`}
          >
            <input
              type="radio"
              name={name}
              value={opt}
              required
              checked={value === opt}
              onChange={() => setValue(opt)}
              className="sr-only"
            />
            {opt}
          </label>
        ))}
      </div>
    </FormField>
  );
}
