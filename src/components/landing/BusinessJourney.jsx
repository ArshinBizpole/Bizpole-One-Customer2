import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { ArrowUpRight, ArrowRight } from "lucide-react";
import { removeSecureItem } from "../../utils/secureStorage";
import { JOURNL_URL, openExternal } from "../../utils/externalLinks";
import { Reveal } from "../Reveal";
import { C } from "./landingData";

// Link targets: `href` = static landing page (full page load), `to` = in-app
// route, `external` = other site in a new tab, `existing` = onboard flow.
const PATHS = [
  {
    key: "start",
    label: "Start",
    sub: "I want to start a business",
    question: "How do I make my business official?",
    desc: "Register the right type of company and protect your brand name from day one.",
    cta: { label: "Start your business", to: "/startbusiness/services" },
    cards: [
      { title: "Private Limited Company", desc: "The most trusted choice for startups and growing businesses.", href: "/private-limited-company-registration" },
      { title: "Limited Liability Partnership (LLP)", desc: "Limited risk, with the ease of a partnership.", href: "/company-registration#sit-llp" },
      { title: "One Person Company", desc: "Your own company, with full control as a single founder.", to: "/startbusiness/services" },
      { title: "Trademark registration", desc: "Protect your brand name and logo from day one.", href: "/trademark-registration" },
    ],
  },
  {
    key: "run",
    label: "Run",
    sub: "I already run a business",
    question: "How do I stay compliant without the stress?",
    desc: "Bring your company to Bizpole. Your expert takes care of GST, filings and deadlines while you run the business.",
    cta: { label: "Onboard my company", to: "/existing-companies", existing: true },
    cards: [
      { title: "GST registration", desc: "Get your GSTIN with an expert-filed application.", href: "/gst-registration" },
      { title: "GST and tax filings", desc: "Monthly and yearly returns, filed before the due date.", to: "/existing-companies", existing: true },
      { title: "Yearly company filings", desc: "ROC and annual compliance, handled for you every year.", to: "/existing-companies", existing: true },
      { title: "Accounting with Journl", desc: "GST-ready books, billing and reports in one place.", external: JOURNL_URL },
    ],
  },
  {
    key: "grow",
    label: "Grow",
    sub: "I'm ready to grow and raise money",
    question: "How do I protect and grow what I've built?",
    desc: "Protect your brand, get ready for investors and add the services you need as you scale.",
    cta: { label: "Talk to an expert", to: "/contact" },
    cards: [
      { title: "Free trademark search", desc: "See if your brand name is free in seconds.", to: "/trademark-search" },
      { title: "Trademark registration", desc: "File your trademark with an expert, start to finish.", href: "/trademark-registration" },
      { title: "Fundraising support", desc: "Get your company ready to raise money.", to: "/contact" },
      { title: "All services", desc: "Every registration, licence and filing we handle.", to: "/services" },
    ],
  },
];

export default function BusinessJourney() {
  const navigate = useNavigate();
  const [active, setActive] = useState(0);
  const p = PATHS[active];

  const open = (t) => {
    if (t.external) return openExternal(t.external);
    if (t.href) {
      window.location.href = t.href;
      return;
    }
    if (t.existing) removeSecureItem("onboardingStep");
    navigate(t.to);
  };

  return (
    <section className="py-16 md:py-24" style={{ background: C.cream }}>
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8 lg:px-12">
        <Reveal className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-[0.16em]" style={{ color: C.coral }}>Your journey</span>
            <h2 className="mt-3 text-[clamp(30px,4vw,50px)] font-semibold leading-tight tracking-[-0.02em] text-[#1a1a1a]">
              Where is your business <span style={{ color: C.coral }}>today?</span>
            </h2>
          </div>
          <p className="max-w-xs text-[13px] leading-relaxed text-[#1a1a1a]/70">
            Tell us where you are. We&apos;ll show you what Bizpole takes care of next.
          </p>
        </Reveal>

        <div role="tablist" aria-label="Where is your business today" className="mt-9 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
          {PATHS.map((t, i) => {
            const on = i === active;
            return (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={on}
                aria-controls="journey-panel"
                onClick={() => setActive(i)}
                className={`rounded-xl px-5 py-4 text-left transition ${on ? "shadow-sm" : "bg-white/70 ring-1 ring-black/10 hover:bg-white"}`}
                style={on ? { background: C.mustard } : undefined}
              >
                <span className="block text-[17px] font-semibold text-[#1a1a1a]">{t.label}</span>
                <span className="block text-[12px] text-[#1a1a1a]/70">{t.sub}</span>
              </button>
            );
          })}
        </div>

        <div id="journey-panel" role="tabpanel" className="mt-4 overflow-hidden rounded-[22px] bg-[#221F1C]">
          <AnimatePresence mode="wait">
            <motion.div
              key={p.key}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              className="grid grid-cols-1 gap-8 p-6 sm:p-8 lg:grid-cols-[0.85fr_1.4fr] lg:gap-0"
            >
              <div className="flex flex-col lg:border-r lg:border-white/10 lg:pr-8">
                <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#F5C518]">Your path: {p.label}</span>
                <h3 className="mt-3 text-[26px] md:text-[30px] font-semibold leading-tight text-white">{p.question}</h3>
                <p className="mt-3 text-[13px] leading-relaxed text-white/75">{p.desc}</p>
                <button
                  type="button"
                  onClick={() => open(p.cta)}
                  className="mt-8 inline-flex items-center gap-6 self-start rounded-full px-6 py-3 text-[13px] font-semibold text-[#1a1a1a] transition hover:brightness-95 lg:mt-auto"
                  style={{ background: C.mustard }}
                >
                  {p.cta.label} <ArrowRight className="h-4 w-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:pl-8">
                {p.cards.map((card) => (
                  <button
                    key={card.title}
                    type="button"
                    onClick={() => open(card)}
                    className="group flex items-start justify-between gap-3 rounded-xl bg-[#FFFDF8] p-5 text-left transition hover:-translate-y-0.5 hover:shadow-lg"
                  >
                    <span>
                      <span className="block text-[14px] font-semibold text-[#1a1a1a]">{card.title}</span>
                      <span className="mt-3 block text-[12px] leading-relaxed text-[#1a1a1a]/65">{card.desc}</span>
                    </span>
                    <span className="flex h-7 w-7 flex-none items-center justify-center rounded-full bg-[#FBE3DA] text-[#D9503C] transition group-hover:bg-[#EC5F4C] group-hover:text-white">
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </span>
                  </button>
                ))}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
