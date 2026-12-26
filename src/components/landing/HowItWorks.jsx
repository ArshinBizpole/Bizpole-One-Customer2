import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Sparkles, Users, Plus, ChevronRight, User, ArrowUp, FileText, Check } from "lucide-react";
import { removeSecureItem } from "../../utils/secureStorage";
import { Reveal, RevealGroup, RevealItem } from "../Reveal";
import { C } from "./landingData";

// ── Step illustrations (coded, drawn to the design) ────────────────────────
const Line = ({ w, c = "bg-[#D9D9D9]", h = "h-1.5" }) => <span className={`block rounded-full ${h} ${c}`} style={{ width: w }} />;
const Tick = ({ className = "" }) => (
  <span className={`absolute flex items-center gap-1.5 rounded-lg bg-[#FCEFC7] px-1.5 py-1 shadow-sm ring-1 ring-[#F1DC97] ${className}`}>
    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#F5C518]"><Check className="h-2.5 w-2.5" strokeWidth={3} /></span>
    <Line w={22} c="bg-[#1a1a1a]/30" h="h-1" />
  </span>
);

const ChatArt = () => (
  <div className="relative h-[100px] w-[150px]">
    <div className="absolute left-0 top-2 w-[118px] rounded-xl bg-white p-2.5 shadow-md ring-1 ring-black/5">
      <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#FCEFC7]"><User className="h-3.5 w-3.5" /></span>
      <div className="mt-2 space-y-1"><Line w="70%" /><Line w="45%" /></div>
    </div>
    <div className="absolute right-0 top-0 rounded-lg bg-[#1a1a1a] px-2.5 py-2 shadow-md space-y-1"><Line w={46} c="bg-white/60" h="h-1" /><Line w={32} c="bg-white/40" h="h-1" /></div>
    <div className="absolute right-1 bottom-1 rounded-lg bg-[#EBC24B] px-2.5 py-2 shadow-md ring-1 ring-[#1a1a1a]/10 space-y-1"><Line w={44} c="bg-[#1a1a1a]/50" h="h-1" /><Line w={30} c="bg-[#1a1a1a]/30" h="h-1" /></div>
  </div>
);

const QuoteArt = () => (
  <div className="relative h-[100px] w-[150px]">
    <div className="absolute left-3 top-0 h-[96px] w-[100px] rounded-lg bg-white p-2.5 shadow-md ring-1 ring-black/5 [clip-path:polygon(0_0,82%_0,100%_16%,100%_100%,0_100%)]">
      <Line w="45%" c="bg-[#EC5F4C]" />
      <div className="mt-2 rounded-md bg-[#FDE4DF] px-2 py-1.5 text-[11px] font-bold text-[#1a1a1a]">₹ —</div>
      <div className="mt-2 space-y-1"><Line w="80%" /><Line w="60%" /></div>
    </div>
    <span className="absolute right-[38px] top-0 h-4 w-4 bg-[#F3C7BF] [clip-path:polygon(0_0,100%_100%,0_100%)]" />
    <Tick className="right-0 bottom-3" />
  </div>
);

const PayArt = () => (
  <div className="relative h-[100px] w-[150px]">
    <div className="absolute left-2 top-0 w-[112px] rounded-xl bg-white p-2.5 shadow-md ring-1 ring-black/5">
      <div className="flex items-center gap-1.5"><span className="h-3 w-4 rounded-sm border border-[#1a1a1a]/40" /><Line w={40} /></div>
      <div className="mt-1 text-[24px] font-bold leading-none text-[#1a1a1a]">30%</div>
      <div className="mt-2 h-1.5 rounded-full bg-black/10"><div className="h-full w-[30%] rounded-full bg-[#EBC24B]" /></div>
      <div className="mt-1.5"><Line w="55%" /></div>
    </div>
    <span className="absolute right-0 bottom-0 flex items-center gap-1.5 rounded-lg bg-[#FDE4DF] px-1.5 py-1 shadow-sm ring-1 ring-[#F3C7BF]">
      <span className="flex h-4 w-4 items-center justify-center rounded-full bg-white"><Check className="h-2.5 w-2.5 text-[#EC5F4C]" strokeWidth={3} /></span>
      <Line w={26} c="bg-[#1a1a1a]/30" h="h-1" />
    </span>
  </div>
);

const UploadArt = () => (
  <div className="relative h-[100px] w-[150px]">
    <div className="absolute left-1 top-0 w-[124px] rounded-xl bg-white p-2.5 shadow-md ring-1 ring-black/5">
      <div className="flex items-center justify-between"><Line w={50} c="bg-[#1a1a1a]/70" /><ArrowUp className="h-3.5 w-3.5 text-[#EC5F4C]" /></div>
      <div className="mt-2 flex items-center gap-1.5 rounded-md bg-[#FCEFC7] p-1.5">
        <FileText className="h-3.5 w-3.5" /><div className="flex-1 space-y-1"><Line w="80%" c="bg-[#1a1a1a]/25" h="h-1" /><Line w="55%" c="bg-[#1a1a1a]/20" h="h-1" /></div>
      </div>
      <div className="mt-2 space-y-1"><Line w="70%" c="bg-[#EC5F4C]" h="h-1" /><Line w="50%" /></div>
    </div>
    <Tick className="right-0 bottom-0" />
  </div>
);

// Dotted wave joining the four steps. It draws itself left → right when it
// scrolls into view, then the dots keep flowing left → right and a small
// yellow dot travels from step 01 to step 04 on a loop.
const WAVE = "M0 40 C 80 -10, 170 -10, 250 40 S 420 90, 500 40 S 670 -10, 750 40 S 920 90, 1000 40";

const FlowWave = () => {
  const reduce = useReducedMotion();
  const [drawn, setDrawn] = useState(false);
  return (
    <svg aria-hidden="true" viewBox="0 0 1000 80" preserveAspectRatio="none" className="pointer-events-none absolute left-[10%] right-[10%] top-6 hidden h-16 w-[80%] overflow-visible lg:block">
      <style>{`
        @keyframes hiw-wave-flow { to { stroke-dashoffset: -18; } }
        .hiw-wave { animation: hiw-wave-flow 1.1s linear infinite; }
        @media (prefers-reduced-motion: reduce) { .hiw-wave { animation: none; } }
      `}</style>
      <defs>
        <clipPath id="hiw-wave-reveal">
          <motion.rect
            x="0" y="-20" height="120"
            initial={{ width: reduce ? 1000 : 0 }}
            whileInView={{ width: 1000 }}
            viewport={{ once: true, amount: 0.6 }}
            transition={{ duration: 1.8, ease: [0.65, 0, 0.35, 1] }}
            onAnimationComplete={() => setDrawn(true)}
          />
        </clipPath>
      </defs>
      <path
        d={WAVE}
        clipPath="url(#hiw-wave-reveal)"
        className="hiw-wave"
        fill="none"
        stroke="#1a1a1a"
        strokeOpacity="0.55"
        strokeWidth="2"
        strokeDasharray="2 7"
        strokeLinecap="round"
      />
      {drawn && !reduce && (
        <g>
          <circle r="9" fill="#F5C518" opacity="0.25">
            <animateMotion dur="7s" repeatCount="indefinite" path={WAVE} calcMode="spline" keyTimes="0;1" keySplines="0.45 0 0.55 1" />
          </circle>
          <circle r="4.5" fill="#F5C518" stroke="#fff" strokeWidth="1.5">
            <animateMotion dur="7s" repeatCount="indefinite" path={WAVE} calcMode="spline" keyTimes="0;1" keySplines="0.45 0 0.55 1" />
          </circle>
        </g>
      )}
    </svg>
  );
};

const STEPS = [
  { Art: ChatArt, title: "Say hello", desc: "Call, WhatsApp, fill the form or visit any of our 12+ offices. You get your own expert.", effort: "a quick message" },
  { Art: QuoteArt, title: "Get one clear price", desc: "We reply within 2 working hours with a fixed quote. Everything included is listed.", effort: "read the quote" },
  { Art: PayArt, title: "Start with 30%", desc: "You pay the rest step by step, only as the work gets done.", effort: "one payment" },
  { Art: UploadArt, title: "Upload once, then relax", desc: "Our AI reads your papers and fills the forms. An expert checks and files. You watch it live.", effort: "upload once" },
];

const INCLUDED = [
  "Your own dedicated expert",
  "One fixed quote, everything listed",
  "Government fees shown upfront",
  "Pay step by step as work is done",
  "Document checklist made for you",
  "Secure document locker",
  "AI-filled forms, checked by an expert",
  "Live tracking on web and app",
  "Reminders before every deadline",
  "Replies within 2 working hours",
  "GST invoices for every payment",
  "Certificates ready to download",
];

export default function HowItWorks() {
  const navigate = useNavigate();
  const [showAll, setShowAll] = useState(false);

  return (
    <section className="py-16 md:py-24" style={{ background: C.page }}>
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8 lg:px-12">
        <Reveal className="text-center">
          <span className="inline-block rounded-full bg-[#FDE4DF] px-4 py-1.5 text-[11px] font-medium text-[#D9503C]">How it works</span>
          <h2 className="mt-5 text-[clamp(32px,4.4vw,56px)] font-semibold leading-[1.05] tracking-[-0.02em] text-[#1a1a1a]">
            Your part is small.
            <span className="block" style={{ color: C.coral }}>We do the rest.</span>
          </h2>
          <p className="mt-4 text-[13px] text-[#1a1a1a]/70">Smart tools do the heavy lifting. A qualified expert checks every step.</p>
        </Reveal>

        {/* Steps */}
        <div className="relative mt-14">
          <FlowWave />
          <RevealGroup className="relative grid grid-cols-1 gap-12 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
            {STEPS.map(({ Art, title, desc, effort }, i) => (
              <RevealItem key={title} className="flex flex-col items-center text-center">
                <div className="flex h-[110px] items-center justify-center"><Art /></div>
                <span className="mt-6 rounded-full bg-white px-2.5 py-0.5 text-[10px] font-semibold text-[#1a1a1a]/70 ring-1 ring-black/10">0{i + 1}</span>
                <h3 className="mt-3 text-[20px] font-semibold text-[#1a1a1a]">{title}</h3>
                <p className="mt-2 max-w-[260px] text-[13px] leading-relaxed text-[#1a1a1a]/70">{desc}</p>
                <span className="mt-4 rounded-md bg-[#FCEFC7] px-3 py-1.5 text-[11px] font-medium text-[#1a1a1a]">Your effort: {effort}</span>
              </RevealItem>
            ))}
          </RevealGroup>
        </div>

        {/* You | Bizpole does everything else */}
        <Reveal className="mt-16">
          <div className="flex h-10 items-center overflow-hidden rounded-full bg-[#1a1a1a] text-[13px] font-medium">
            <span className="flex h-full w-[14%] min-w-[64px] items-center justify-center rounded-full bg-[#EBC24B] text-[#1a1a1a]">You</span>
            <span className="flex-1 text-center text-white">Bizpole does everything else</span>
          </div>

          <div className="mt-4 grid grid-cols-1 items-center gap-3 md:grid-cols-[1fr_auto_1fr]">
            <div className="flex items-center gap-5 rounded-2xl bg-white p-5 shadow-[0_6px_24px_-12px_rgba(0,0,0,0.15)] ring-1 ring-black/5">
              <Sparkles className="h-6 w-6 flex-none text-[#1a1a1a]" />
              <div className="border-l border-black/10 pl-5">
                <div className="text-[15px] font-semibold text-[#1a1a1a]">AI</div>
                <div className="text-[12px] text-[#1a1a1a]/65">Workflow automation, ready documents, real-time updates and more.</div>
              </div>
            </div>
            <span className="mx-auto flex h-8 w-8 items-center justify-center rounded-full bg-[#EC5F4C] text-white shadow-md">
              <Plus className="h-4 w-4" strokeWidth={3} />
            </span>
            <div className="flex items-center gap-5 rounded-2xl bg-[#FDF3EC] p-5 ring-1 ring-[#F6DCCB]">
              <Users className="h-6 w-6 flex-none text-[#1a1a1a]" />
              <div className="border-l border-black/10 pl-5">
                <div className="text-[15px] font-semibold text-[#1a1a1a]">Experts</div>
                <div className="text-[12px] text-[#1a1a1a]/65">Dedicated professionals, personal support and complete compliance.</div>
              </div>
            </div>
          </div>

          {/* 12 things included */}
          <div className="mt-4 rounded-2xl bg-[#1a1a1a] text-white">
            <div className="flex flex-wrap items-center gap-5 p-5 sm:flex-nowrap">
              <span className="text-[40px] font-bold leading-none text-[#F5C518]">12</span>
              <div className="flex-1 border-l border-white/15 pl-5">
                <div className="text-[15px] font-semibold">Things included with every service</div>
                <div className="text-[12px] text-white/60">No additions. No surprise charges. Just complete value.</div>
              </div>
              <button
                type="button"
                onClick={() => setShowAll((v) => !v)}
                aria-expanded={showAll}
                className="inline-flex items-center gap-3 rounded-full bg-white py-1.5 pl-4 pr-1.5 text-[12px] font-semibold text-[#1a1a1a] hover:bg-white/90"
              >
                {showAll ? "Hide list" : "Show all 12"}
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#EC5F4C] text-white">
                  <ChevronRight className={`h-3.5 w-3.5 transition-transform ${showAll ? "rotate-90" : ""}`} />
                </span>
              </button>
            </div>
            <AnimatePresence initial={false}>
              {showAll && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.3 }}
                  className="overflow-hidden"
                >
                  <ul className="grid grid-cols-1 gap-x-6 gap-y-3 border-t border-white/10 px-5 pb-6 pt-5 sm:grid-cols-2 lg:grid-cols-3">
                    {INCLUDED.map((t) => (
                      <li key={t} className="flex items-center gap-3 text-[13px] text-white/85">
                        <span className="flex h-5 w-5 flex-none items-center justify-center rounded-full bg-[#F5C518] text-[#1a1a1a]">
                          <Check className="h-3 w-3" strokeWidth={3} />
                        </span>
                        {t}
                      </li>
                    ))}
                  </ul>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="mt-6 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <p className="text-[15px] font-semibold text-[#1a1a1a]">
              Ready when you are.{" "}
              <span className="border-b-2 border-[#F5C518]" style={{ color: C.coral }}>No add-ons. No surprises.</span>
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => navigate("/startbusiness/services")}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#F5C518] px-5 py-2.5 text-[13px] font-semibold text-[#1a1a1a] shadow-sm hover:brightness-95"
              >
                Start your business <ChevronRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => { removeSecureItem("onboardingStep"); navigate("/existing-companies"); }}
                className="rounded-full border border-[#1a1a1a] bg-white px-5 py-2.5 text-[13px] font-semibold text-[#1a1a1a] hover:bg-[#1a1a1a] hover:text-white transition"
              >
                Join with your company
              </button>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
