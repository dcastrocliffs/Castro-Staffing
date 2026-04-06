"use client";

import { useState, useEffect, useRef } from "react";
import { supabase } from "@/lib/supabase";

export default function Home() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<
    { sender: "bot" | "user"; text: string }[]
  >([
    {
      sender: "bot",
      text: "Hey! 👋 I'm the Castro Staffing assistant. Are you looking to hire workers for your business, or are you looking for work yourself?",
    },
  ]);
  const [chatInput, setChatInput] = useState("");
  const [chatTyping, setChatTyping] = useState(false);
  const [contactSubmitting, setContactSubmitting] = useState(false);
  const [contactSuccess, setContactSuccess] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  function toggleChat() {
    setChatOpen((prev) => !prev);
  }

  // Keep a ref to conversation history for the API (excludes the initial greeting)
  const conversationRef = useRef<{ role: "user" | "assistant"; content: string }[]>([]);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages, chatTyping]);

  async function sendChat() {
    const msg = chatInput.trim();
    if (!msg || chatTyping) return;

    // Add user message to UI and conversation history
    setChatMessages((prev) => [...prev, { sender: "user", text: msg }]);
    conversationRef.current.push({ role: "user", content: msg });
    setChatInput("");
    setChatTyping(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: conversationRef.current }),
      });

      if (!res.ok) throw new Error("Chat request failed");

      const reader = res.body!.getReader();
      const decoder = new TextDecoder();
      let botText = "";

      // Add an empty bot message that we'll stream into
      setChatMessages((prev) => [...prev, { sender: "bot", text: "" }]);
      setChatTyping(false);

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        botText += decoder.decode(value, { stream: true });
        const currentText = botText;
        setChatMessages((prev) => {
          const updated = [...prev];
          updated[updated.length - 1] = { sender: "bot", text: currentText };
          return updated;
        });
      }

      // Save final bot response to conversation history
      conversationRef.current.push({ role: "assistant", content: botText });
    } catch (err) {
      console.error(err);
      setChatTyping(false);
      setChatMessages((prev) => [
        ...prev,
        {
          sender: "bot",
          text: "Sorry, I'm having trouble connecting right now. Please fill out the contact form above or call us directly!",
        },
      ]);
    }
  }

  async function handleContactSubmit(e: React.FormEvent) {
    e.preventDefault();
    setContactSubmitting(true);
    const form = e.target as HTMLFormElement;
    const data = new FormData(form);

    const { error } = await supabase.from("leads").insert({
      contact_name: data.get("name"),
      company_name: data.get("company"),
      phone: data.get("phone"),
      email: data.get("email") || null,
      industry: data.get("industry") || null,
      notes: data.get("message") || null,
      source: "website",
    });

    setContactSubmitting(false);
    if (error) {
      alert("Something went wrong. Please try again or call us directly.");
      console.error(error);
      return;
    }
    setContactSuccess(true);
    form.reset();
  }

  return (
    <>
      {/* NAV */}
      <nav
        className={`fixed top-0 left-0 right-0 z-100 flex items-center justify-between transition-all duration-300 ${
          scrolled
            ? "py-3.5 px-8 bg-navy/95"
            : "py-5 px-8 bg-navy/85"
        } backdrop-blur-[20px] border-b border-amber/8`}
      >
        <div className="font-body font-extrabold text-[1.15rem] tracking-[0.12em] uppercase text-white">
          Castro <span className="text-amber">Staffing</span>
        </div>
        <button
          className="md:hidden flex flex-col gap-[5px] bg-transparent border-none cursor-pointer"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-label="Menu"
        >
          <span className="block w-6 h-0.5 bg-white" />
          <span className="block w-6 h-0.5 bg-white" />
          <span className="block w-6 h-0.5 bg-white" />
        </button>
        <ul
          className={`list-none flex gap-9 items-center ${
            mobileMenuOpen
              ? "flex flex-col absolute top-full left-0 right-0 bg-navy py-6 px-8 border-b border-amber/10 gap-5"
              : "max-md:hidden"
          }`}
        >
          <li>
            <a
              href="#services"
              className="text-gray-200 no-underline text-[0.85rem] font-medium tracking-[0.04em] hover:text-amber transition-colors"
            >
              Services
            </a>
          </li>
          <li>
            <a
              href="#why"
              className="text-gray-200 no-underline text-[0.85rem] font-medium tracking-[0.04em] hover:text-amber transition-colors"
            >
              Why Us
            </a>
          </li>
          <li>
            <a
              href="#contact"
              className="text-gray-200 no-underline text-[0.85rem] font-medium tracking-[0.04em] hover:text-amber transition-colors"
            >
              Contact
            </a>
          </li>
          <li>
            <a
              href="#apply"
              className="text-gray-200 no-underline text-[0.85rem] font-medium tracking-[0.04em] hover:text-amber transition-colors"
            >
              Apply for Work
            </a>
          </li>
          <li>
            <a
              href="#contact"
              className="bg-amber text-navy! px-5 py-2.5 rounded-md font-bold text-[0.85rem] no-underline hover:translate-y-[-1px] hover:shadow-[0_4px_20px_rgba(245,166,35,0.35)] transition-all"
            >
              Request Workers
            </a>
          </li>
        </ul>
      </nav>

      {/* HERO */}
      <section className="min-h-screen flex items-center relative overflow-hidden pt-32 pb-16 px-8 max-sm:pt-28 max-sm:pb-12 max-sm:px-5">
        {/* Grid background */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage:
              "linear-gradient(rgba(245,166,35,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(245,166,35,0.03) 1px, transparent 1px)",
            backgroundSize: "80px 80px",
          }}
        />
        {/* Radial glow */}
        <div
          className="absolute pointer-events-none"
          style={{
            top: "-50%",
            right: "-20%",
            width: "80vw",
            height: "80vw",
            background:
              "radial-gradient(circle, rgba(245,166,35,0.06) 0%, transparent 60%)",
          }}
        />
        {/* Bottom line */}
        <div
          className="absolute bottom-0 left-0 right-0 h-px"
          style={{
            background:
              "linear-gradient(90deg, transparent, rgba(245,166,35,0.2), transparent)",
          }}
        />
        <div className="max-w-[800px] relative z-2 ml-[6%] max-[900px]:ml-0">
          <div className="animate-fadeInUp inline-flex items-center gap-2 bg-amber/10 border border-amber/20 py-1.5 px-4 rounded-full text-[0.78rem] font-semibold text-amber tracking-[0.06em] uppercase mb-8">
            <span className="w-[7px] h-[7px] bg-green rounded-full animate-pulse-dot" />
            Now Accepting New Clients
          </div>
          <h1 className="animate-fadeInUp-1 font-display text-[clamp(2.8rem,6vw,4.8rem)] leading-[1.08] text-white mb-6">
            Reliable Workers.
            <br />
            <em className="not-italic text-amber">On Demand.</em>
          </h1>
          <p className="animate-fadeInUp-2 text-[1.15rem] leading-[1.7] text-gray-200 max-w-[560px] mb-10">
            Castro Staffing supplies insured, vetted labor to warehouses,
            restoration companies, contractors, manufacturers, and businesses
            across the Southeast. Whatever your industry — we staff it.
          </p>
          <div className="animate-fadeInUp-3 flex gap-4 flex-wrap">
            <a
              href="#contact"
              className="bg-amber text-navy py-4 px-8 border-none rounded-lg font-body text-[0.95rem] font-bold cursor-pointer hover:translate-y-[-2px] hover:shadow-[0_8px_30px_rgba(245,166,35,0.3)] transition-all no-underline inline-flex items-center gap-2"
            >
              Request Workers →
            </a>
            <a
              href="#apply"
              className="bg-transparent text-white py-4 px-8 border border-white/15 rounded-lg font-body text-[0.95rem] font-semibold cursor-pointer hover:border-amber hover:text-amber transition-all no-underline inline-flex items-center gap-2"
            >
              Apply for Work
            </a>
          </div>
        </div>
      </section>

      {/* TRUST BAR */}
      <div className="bg-navy-mid border-t border-b border-amber/8 py-10 px-8">
        <div className="max-w-[1100px] mx-auto grid grid-cols-4 gap-6 max-[900px]:grid-cols-2 max-sm:grid-cols-1">
          {[
            { icon: "🛡️", title: "Licensed & Bonded", sub: "South Carolina" },
            { icon: "📋", title: "Workers' Comp", sub: "Full Coverage" },
            { icon: "✅", title: "General Liability", sub: "Insured" },
            { icon: "⏱️", title: "3+ Years", sub: "Proven Track Record" },
          ].map((item) => (
            <div key={item.title} className="text-center py-2">
              <div className="text-[1.6rem] mb-2">{item.icon}</div>
              <strong className="block text-[0.82rem] font-bold tracking-[0.05em] uppercase text-amber mb-0.5">
                {item.title}
              </strong>
              <span className="text-[0.75rem] text-gray-400">
                {item.sub}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* SERVICES */}
      <section id="services" className="bg-navy py-24 px-8 max-sm:py-16 max-sm:px-5">
        <div className="max-w-[1100px] mx-auto">
          <div className="text-[0.72rem] font-bold tracking-[0.18em] uppercase text-amber mb-3">
            What We Staff
          </div>
          <h2 className="font-display text-[clamp(2rem,4vw,3rem)] leading-[1.15] mb-4">
            Any Industry. Any Scale.
          </h2>
          <p className="text-[1.05rem] leading-[1.7] text-gray-200 max-w-[600px] mb-14">
            From 2 workers for a day to 50 for a month — we handle hiring,
            payroll, insurance, and replacements so you can focus on running
            your business.
          </p>
          <div className="grid grid-cols-3 gap-5 max-[900px]:grid-cols-2 max-sm:grid-cols-1">
            {[
              {
                icon: "🏗️",
                title: "Restoration & Remediation",
                desc: "Water damage, fire damage, mold remediation, demolition, and cleanup crews.",
              },
              {
                icon: "🔨",
                title: "General Construction",
                desc: "Framing, drywall, painting, flooring, site prep, and roofing support teams.",
              },
              {
                icon: "📦",
                title: "Warehouse & Distribution",
                desc: "Order picking, packing, loading and unloading, forklift operators, and inventory.",
              },
              {
                icon: "⚙️",
                title: "Manufacturing & Production",
                desc: "Assembly line, machine operators, quality control, and material handling.",
              },
              {
                icon: "🧹",
                title: "Commercial Cleaning",
                desc: "Office cleaning, post-construction cleanup, janitorial, and turnover crews.",
              },
              {
                icon: "🌿",
                title: "Landscaping & Maintenance",
                desc: "Mowing, hardscaping, irrigation, lot clearing, and property maintenance.",
              },
              {
                icon: "🍽️",
                title: "Event & Hospitality",
                desc: "Setup and teardown crews, banquet staff, venue labor, and catering support.",
              },
              {
                icon: "🔧",
                title: "Skilled Trades Support",
                desc: "Helpers for electricians, plumbers, and HVAC crews on commercial and residential jobs.",
              },
              {
                icon: "📈",
                title: "Surge & Project Staffing",
                desc: "Short-term crews for large jobs, seasonal demand, or any industry spike you're facing.",
              },
            ].map((service) => (
              <div
                key={service.title}
                className="group bg-navy-mid border border-white/4 rounded-xl p-8 py-8 px-7 transition-all duration-300 relative overflow-hidden hover:border-amber/15 hover:translate-y-[-3px]"
              >
                <div className="absolute top-0 left-0 right-0 h-0.5 bg-amber scale-x-0 group-hover:scale-x-100 transition-transform duration-300" />
                <div className="w-11 h-11 bg-amber/10 rounded-[10px] flex items-center justify-center text-[1.3rem] mb-5">
                  {service.icon}
                </div>
                <h3 className="text-[1.05rem] font-bold mb-2.5">
                  {service.title}
                </h3>
                <p className="text-[0.85rem] leading-[1.65] text-gray-400">
                  {service.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* WHY US */}
      <section
        id="why"
        className="py-24 px-8 max-sm:py-16 max-sm:px-5"
        style={{
          background:
            "linear-gradient(180deg, var(--color-navy) 0%, var(--color-navy-mid) 100%)",
        }}
      >
        <div className="max-w-[1100px] mx-auto">
          <div className="grid grid-cols-2 gap-16 items-center max-[900px]:grid-cols-1">
            <div>
              <div className="text-[0.72rem] font-bold tracking-[0.18em] uppercase text-amber mb-3">
                Why Castro Staffing
              </div>
              <h2 className="font-display text-[clamp(2rem,4vw,3rem)] leading-[1.15] mb-4">
                We Handle Everything.
                <br />
                You Stay Staffed.
              </h2>
              <p className="text-[1.05rem] leading-[1.7] text-gray-200 max-w-[600px] mb-10">
                One call. Crews on-site within 24–48 hours. No HR headaches, no
                workers&apos; comp liability, no turnover costs.
              </p>
              <div className="flex flex-col gap-7">
                {[
                  {
                    icon: "⚡",
                    title: "Crews Ready in 24–48 Hours",
                    desc: "Tell us what you need and when. We deploy vetted, insured workers to your site fast.",
                  },
                  {
                    icon: "💼",
                    title: "We Handle Payroll & Insurance",
                    desc: "Hiring, payroll, workers' comp, general liability — all on us. You get a simple hourly rate.",
                  },
                  {
                    icon: "🔄",
                    title: "No-Show? We Replace Same Day",
                    desc: "If a worker doesn't show, we send a replacement. Your job site never goes understaffed.",
                  },
                  {
                    icon: "📊",
                    title: "Scale Up or Down Anytime",
                    desc: "Need 5 workers this week and 20 next week? No contracts to renegotiate. Just call.",
                  },
                ].map((feature) => (
                  <div
                    key={feature.title}
                    className="flex gap-5 items-start"
                  >
                    <div className="w-10 h-10 min-w-[40px] bg-amber/10 rounded-lg flex items-center justify-center text-[1.1rem] mt-0.5">
                      {feature.icon}
                    </div>
                    <div>
                      <h4 className="text-[0.95rem] font-bold mb-1">
                        {feature.title}
                      </h4>
                      <p className="text-[0.85rem] leading-[1.6] text-gray-400">
                        {feature.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="bg-navy border border-amber/12 rounded-2xl p-12 text-center">
              <div className="font-display text-[4.5rem] text-amber leading-none">
                3+
              </div>
              <div className="text-[1.1rem] font-semibold mt-2 mb-2">
                Years in Operation
              </div>
              <div className="text-[0.85rem] text-gray-400 leading-[1.6]">
                Supplying reliable labor crews to major restoration companies in
                the Greenville, SC area.
              </div>
              <div className="w-10 h-0.5 bg-amber mx-auto my-8" />
              <div className="text-[0.85rem] text-gray-400 leading-[1.6]">
                Based in Greenville, serving the Upstate and expanding throughout
                the Southeast. Spartanburg, Anderson, Simpsonville, Greer,
                Easley, and beyond.
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CONTACT */}
      <section id="contact" className="bg-navy-mid py-24 px-8 max-sm:py-16 max-sm:px-5">
        <div className="max-w-[1100px] mx-auto">
          <div className="grid grid-cols-2 gap-16 max-[900px]:grid-cols-1">
            <div>
              <div className="text-[0.72rem] font-bold tracking-[0.18em] uppercase text-amber mb-3">
                Get In Touch
              </div>
              <h3 className="font-display text-[1.8rem] mb-4">
                Need Workers? Let&apos;s Talk.
              </h3>
              <p className="text-gray-200 leading-[1.7] mb-8">
                Fill out the form and Dennis from Castro Staffing will follow up
                within 24 hours with a custom quote. Or chat with us now using
                the chat button.
              </p>
              <div className="flex items-center gap-3 mb-4 text-gray-200 text-[0.95rem]">
                <div className="w-9 h-9 bg-amber/10 rounded-lg flex items-center justify-center text-[0.95rem]">
                  📍
                </div>
                Greenville, South Carolina
              </div>
              <div className="flex items-center gap-3 mb-4 text-gray-200 text-[0.95rem]">
                <div className="w-9 h-9 bg-amber/10 rounded-lg flex items-center justify-center text-[0.95rem]">
                  📞
                </div>
                <a href="tel:" className="text-amber no-underline">
                  (XXX) XXX-XXXX
                </a>
              </div>
              <div className="flex items-center gap-3 mb-4 text-gray-200 text-[0.95rem]">
                <div className="w-9 h-9 bg-amber/10 rounded-lg flex items-center justify-center text-[0.95rem]">
                  ✉️
                </div>
                <a
                  href="mailto:info@castrostaffing.com"
                  className="text-amber no-underline"
                >
                  info@castrostaffing.com
                </a>
              </div>
            </div>
            <form
              className="flex flex-col gap-4"
              onSubmit={handleContactSubmit}
            >
              <div className="flex gap-4 max-sm:flex-col">
                <input
                  type="text"
                  name="name"
                  placeholder="Your Name"
                  required
                  className="w-full bg-navy border border-white/8 rounded-lg py-3.5 px-4 text-white font-body text-[0.9rem] focus:outline-none focus:border-amber transition-colors"
                />
                <input
                  type="text"
                  name="company"
                  placeholder="Company Name"
                  required
                  className="w-full bg-navy border border-white/8 rounded-lg py-3.5 px-4 text-white font-body text-[0.9rem] focus:outline-none focus:border-amber transition-colors"
                />
              </div>
              <div className="flex gap-4 max-sm:flex-col">
                <input
                  type="tel"
                  name="phone"
                  placeholder="Phone Number"
                  required
                  className="w-full bg-navy border border-white/8 rounded-lg py-3.5 px-4 text-white font-body text-[0.9rem] focus:outline-none focus:border-amber transition-colors"
                />
                <input
                  type="email"
                  name="email"
                  placeholder="Email Address"
                  className="w-full bg-navy border border-white/8 rounded-lg py-3.5 px-4 text-white font-body text-[0.9rem] focus:outline-none focus:border-amber transition-colors"
                />
              </div>
              <select
                name="industry"
                className="w-full bg-navy border border-white/8 rounded-lg py-3.5 px-4 text-white font-body text-[0.9rem] focus:outline-none focus:border-amber transition-colors"
              >
                <option value="">What industry are you in?</option>
                <option value="restoration">
                  Restoration / Remediation
                </option>
                <option value="construction">General Construction</option>
                <option value="warehouse">
                  Warehouse / Distribution
                </option>
                <option value="manufacturing">
                  Manufacturing / Production
                </option>
                <option value="cleaning">Commercial Cleaning</option>
                <option value="landscaping">
                  Landscaping / Maintenance
                </option>
                <option value="hospitality">Event / Hospitality</option>
                <option value="other">Other</option>
              </select>
              <textarea
                name="message"
                placeholder="Tell us what you need — how many workers, what kind of work, when do you need them?"
                className="w-full bg-navy border border-white/8 rounded-lg py-3.5 px-4 text-white font-body text-[0.9rem] focus:outline-none focus:border-amber transition-colors min-h-[120px] resize-y"
              />
              {contactSuccess ? (
                <div className="w-full bg-green/10 border border-green/30 text-green py-4 px-8 rounded-lg text-[0.95rem] font-bold text-center">
                  ✅ Request sent! Dennis will follow up within 24 hours.
                </div>
              ) : (
                <button
                  type="submit"
                  disabled={contactSubmitting}
                  className="w-full bg-amber text-navy py-4 px-8 border-none rounded-lg font-body text-[0.95rem] font-bold cursor-pointer hover:translate-y-[-2px] hover:shadow-[0_8px_30px_rgba(245,166,35,0.3)] transition-all flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed disabled:translate-y-0 disabled:shadow-none"
                >
                  {contactSubmitting ? "Sending..." : "Send Request →"}
                </button>
              )}
            </form>
          </div>
        </div>
      </section>

      {/* APPLY */}
      <section id="apply" className="bg-navy py-24 px-8 max-sm:py-16 max-sm:px-5">
        <div className="max-w-[650px] mx-auto text-center">
          <div className="text-[0.72rem] font-bold tracking-[0.18em] uppercase text-amber mb-3">
            For Workers
          </div>
          <h2 className="font-display text-[clamp(2rem,4vw,3rem)] leading-[1.15] mb-4">
            Looking for Work?
          </h2>
          <p className="text-[1.05rem] leading-[1.7] text-gray-200 mx-auto mb-14">
            Castro Staffing is always looking for reliable, hardworking people.
            Multiple industries, flexible schedules, competitive pay. Apply now
            and we&apos;ll be in touch.
          </p>
          <a
            href="/apply"
            className="bg-amber text-navy py-4.5 px-10 border-none rounded-lg font-body text-[1.05rem] font-bold cursor-pointer hover:translate-y-[-2px] hover:shadow-[0_8px_30px_rgba(245,166,35,0.3)] transition-all no-underline inline-flex items-center gap-2"
          >
            Apply Now →
          </a>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-navy border-t border-white/5 py-12 px-8 text-center">
        <p className="text-gray-600 text-[0.8rem]">
          &copy; 2026 Castro Staffing LLC. All rights reserved. Greenville,
          South Carolina.
          <br />
          Licensed &amp; Bonded · Workers&apos; Comp · General Liability Insured
        </p>
      </footer>

      {/* CHATBOT BUBBLE */}
      {!chatOpen && (
        <button
          className="fixed bottom-6 right-6 w-15 h-15 bg-amber rounded-full flex items-center justify-center cursor-pointer shadow-[0_4px_25px_rgba(245,166,35,0.4)] z-200 border-none hover:scale-108 hover:shadow-[0_6px_35px_rgba(245,166,35,0.5)] transition-all"
          onClick={toggleChat}
          aria-label="Chat with us"
        >
          <svg
            viewBox="0 0 24 24"
            className="w-[26px] h-[26px] fill-navy"
          >
            <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H5.17L4 17.17V4h16v12z" />
            <path d="M7 9h10v2H7zm0-3h10v2H7z" />
          </svg>
        </button>
      )}

      {/* CHAT PANEL */}
      {chatOpen && (
        <div className="fixed bottom-6 right-6 w-[380px] h-[520px] bg-navy border border-amber/15 rounded-2xl z-201 flex flex-col overflow-hidden shadow-[0_20px_60px_rgba(0,0,0,0.5)] max-sm:w-[calc(100vw-1.5rem)] max-sm:right-3 max-sm:bottom-3 max-sm:h-[70vh]">
          <div className="py-4 px-5 bg-navy-mid border-b border-amber/10 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 bg-amber rounded-full flex items-center justify-center font-extrabold text-[0.7rem] text-navy">
                CS
              </div>
              <div>
                <strong className="text-[0.85rem] block">
                  Castro Staffing
                </strong>
                <span className="text-[0.7rem] text-green">
                  ● Online now
                </span>
              </div>
            </div>
            <button
              className="bg-transparent border-none text-gray-400 text-[1.3rem] cursor-pointer p-1 leading-none"
              onClick={toggleChat}
            >
              ✕
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-3.5">
            {chatMessages.map((msg, i) => (
              <div
                key={i}
                className={`max-w-[85%] py-3 px-4 rounded-xl text-[0.85rem] leading-[1.55] animate-msgIn ${
                  msg.sender === "bot"
                    ? "bg-navy-mid border border-white/5 self-start rounded-bl-sm"
                    : "bg-amber text-navy font-medium self-end rounded-br-sm"
                }`}
              >
                {msg.text}
              </div>
            ))}
            {chatTyping && (
              <div className="self-start py-2.5 px-4 bg-navy-mid border border-white/5 rounded-xl rounded-bl-sm text-[0.85rem] text-gray-400">
                Typing...
              </div>
            )}
            <div ref={chatEndRef} />
          </div>
          <div className="py-3.5 px-4 border-t border-white/5 flex gap-2">
            <input
              type="text"
              className="flex-1 bg-navy-mid border border-white/8 rounded-lg py-2.5 px-3.5 text-white font-body text-[0.85rem] focus:outline-none focus:border-amber"
              placeholder="Type a message..."
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && sendChat()}
            />
            <button
              className="bg-amber border-none rounded-lg w-10 cursor-pointer flex items-center justify-center hover:scale-105 transition-transform"
              onClick={sendChat}
            >
              <svg
                viewBox="0 0 24 24"
                className="w-[18px] h-[18px] fill-navy"
              >
                <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
              </svg>
            </button>
          </div>
        </div>
      )}
    </>
  );
}
