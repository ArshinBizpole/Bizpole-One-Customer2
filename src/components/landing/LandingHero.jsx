import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Sparkles, Home as HomeIcon, Layers, FileText, Receipt, MessageCircle, Search, Bell } from "lucide-react";
import { FaCcVisa, FaCcMastercard } from "react-icons/fa";
import { SiGooglepay, SiPhonepe, SiPaytm } from "react-icons/si";
import { removeSecureItem } from "../../utils/secureStorage";
import { Reveal } from "../Reveal";
import { C, FIGURES } from "./landingData";

const EASE = [0.16, 1, 0.3, 1];

// ── Coded product preview: dashboard window + phone ─────────────────────────
const SERVICES = [
  { name: "Private Limited Company", state: "Kerala", status: "In progress", pct: 62, tone: "bg-[#FFF4CC] text-[#8a6a00]" },
  { name: "GST Registration", state: "Kerala", status: "Completed", pct: 100, tone: "bg-[#E3F5E1] text-[#2E7D32]" },
  { name: "Trademark Filing", state: "Class 30", status: "Filed", pct: 80, tone: "bg-[#E8EEFF] text-[#3949AB]" },
  { name: "Annual ROC Filing", state: "FY 2026-27", status: "Due 30 Sep", pct: 20, tone: "bg-[#FDE7E4] text-[#C2412D]" },
  { name: "GST Returns", state: "Monthly", status: "On track", pct: 45, tone: "bg-[#FFF4CC] text-[#8a6a00]" },
  { name: "Bookkeeping", state: "Journl", status: "Live", pct: 70, tone: "bg-[#E3F5E1] text-[#2E7D32]" },
];

const DashboardWindow = () => (
  <div className="rounded-2xl bg-white shadow-[0_24px_60px_-20px_rgba(0,0,0,0.25)] ring-1 ring-black/5 overflow-hidden">
    <div className="flex items-center gap-1.5 px-3 py-2 border-b border-black/5">
      {["#FF5F57", "#FEBC2E", "#28C840"].map((c) => <span key={c} className="h-2 w-2 rounded-full" style={{ background: c }} />)}
    </div>
    <div className="grid grid-cols-[92px_1fr] min-h-[250px]">
      <div className="border-r border-black/5 p-2.5 flex flex-col gap-1 text-[9px] text-gray-500">
        <span className="mb-2 text-[11px] font-bold text-[#1a1a1a]">Bizpo<span style={{ color: C.coral }}>1</span>e</span>
        {[[HomeIcon, "Home"], [Layers, "Services", true], [FileText, "Documents"], [Receipt, "Billing"], [MessageCircle, "Support"]].map(([Icon, label, on]) => (
          <span key={label} className={`flex items-center gap-1.5 rounded-md px-1.5 py-1 ${on ? "bg-[#FFF4CC] text-[#1a1a1a] font-semibold" : ""}`}>
            <Icon className="h-2.5 w-2.5" /> {label}
          </span>
        ))}
      </div>
      <div className="p-3">
        <div className="mb-2.5 flex items-center justify-between">
          <span className="text-[11px] font-semibold text-[#1a1a1a]">My services</span>
          <span className="flex items-center gap-1.5 text-gray-400">
            <Search className="h-2.5 w-2.5" /><Bell className="h-2.5 w-2.5" />
            <span className="rounded border border-black/10 px-1.5 py-0.5 text-[8px] text-gray-600">+ Add service</span>
          </span>
        </div>
        <div className="grid grid-cols-2 xl:grid-cols-3 gap-2">
          {SERVICES.map((s) => (
            <div key={s.name} className="rounded-lg border border-black/[0.06] p-2">
              <div className="flex items-start justify-between gap-1">
                <span className="text-[8.5px] font-semibold leading-tight text-[#1a1a1a]">{s.name}</span>
              </div>
              <div className="mt-0.5 text-[7.5px] text-gray-400">{s.state}</div>
              <span className={`mt-1.5 inline-block rounded px-1 py-[1px] text-[7px] font-semibold ${s.tone}`}>{s.status}</span>
              <div className="mt-1.5 h-[3px] rounded-full bg-black/[0.06]">
                <div className="h-full rounded-full" style={{ width: `${s.pct}%`, background: s.pct === 100 ? "#43A047" : C.yellow }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  </div>
);

const PhonePreview = () => (
  <div className="w-[150px] sm:w-[170px] rounded-[28px] bg-[#1a1a1a] p-[5px] shadow-[0_30px_60px_-15px_rgba(0,0,0,0.45)]">
    <div className="relative rounded-[23px] bg-[#FAFAF8] overflow-hidden h-[300px] sm:h-[330px] px-2.5 pt-6">
      <span className="absolute top-[6px] left-1/2 -translate-x-1/2 h-[13px] w-[52px] rounded-full bg-[#1a1a1a]" />
      <div className="flex items-center justify-between">
        <div>
          <div className="text-[10px] font-bold text-[#1a1a1a]">Hello, Anu 👋</div>
          <div className="text-[7px] text-gray-400">Here is today at a glance</div>
        </div>
        <span className="h-6 w-6 rounded-full bg-[#F5C518] text-[8px] font-bold flex items-center justify-center">AN</span>
      </div>
      <div className="mt-2.5 rounded-xl bg-[#1a1a1a] p-2.5 text-white">
        <div className="text-[6.5px] uppercase tracking-wider text-[#F5C518]">Private Limited</div>
        <div className="mt-0.5 text-[10px] font-semibold leading-tight">Name approved. Incorporation filed.</div>
        <div className="mt-2 h-1 rounded-full bg-white/15"><div className="h-full w-[62%] rounded-full bg-[#F5C518]" /></div>
        <div className="mt-1 text-[6.5px] text-white/60">Step 4 of 6 · Expert: Saranya</div>
      </div>
      <div className="mt-2 rounded-xl p-2.5" style={{ background: C.mustard }}>
        <div className="text-[6.5px] uppercase tracking-wider text-[#1a1a1a]/70">Reminder</div>
        <div className="mt-0.5 text-[10px] font-semibold leading-tight text-[#1a1a1a]">GSTR-3B due in 4 days</div>
        <div className="mt-1 text-[6.5px] text-[#1a1a1a]/70">Your expert files it before the date.</div>
      </div>
      <div className="mt-2 rounded-xl bg-white p-2 ring-1 ring-black/5 flex items-center gap-2">
        <span className="h-5 w-5 rounded-full bg-[#E3F5E1] text-[#2E7D32] text-[9px] flex items-center justify-center">✓</span>
        <span className="text-[8px] font-medium text-[#1a1a1a]">GST certificate ready to download</span>
      </div>
    </div>
  </div>
);

// ── Trust strip icons (drawn to the design) ────────────────────────────────
const BarsIcon = () => (
  <svg viewBox="0 0 40 40" className="h-10 w-10" aria-hidden="true">
    {[[6, 22, 18], [16, 14, 26], [26, 6, 34]].map(([x, y, h]) => <rect key={x} x={x} y={y} width="7" height={h - y + 12} rx="1.5" fill="#E8913A" />)}
  </svg>
);
const PinIcon = () => (
  <svg viewBox="0 0 40 40" className="h-10 w-10" aria-hidden="true">
    <path d="M20 4c-6.6 0-12 5.1-12 11.6C8 24.4 20 36 20 36s12-11.6 12-20.4C32 9.1 26.6 4 20 4z" fill="#F5C518" />
    <circle cx="20" cy="15.5" r="4.5" fill="#fff" />
  </svg>
);
const PeopleIcon = () => (
  <svg viewBox="0 0 48 40" className="h-10 w-12" aria-hidden="true" fill="#EC5F4C">
    <circle cx="24" cy="11" r="6" /><path d="M13 32c0-6.6 4.9-11 11-11s11 4.4 11 11z" />
    <circle cx="10" cy="14" r="4.5" /><path d="M1 32c0-5 3.6-8.6 8.5-8.6 1.6 0 3 .4 4.3 1.1-2 2.2-3.2 4.9-3.4 7.5z" />
    <circle cx="38" cy="14" r="4.5" /><path d="M47 32c0-5-3.6-8.6-8.5-8.6-1.6 0-3 .4-4.3 1.1 2 2.2 3.2 4.9 3.4 7.5z" />
  </svg>
);

const STATS = [
  { value: FIGURES.businesses, label: "Businesses", sub: "Growing with us", Icon: BarsIcon },
  { value: FIGURES.offices, label: "Offices", sub: "Across India", Icon: PinIcon },
  { value: FIGURES.experts, label: "Experts and team members", sub: "Working for you", Icon: PeopleIcon },
];

// Methods customers can really pay with (Easebuzz: UPI, cards, net banking).
const Tile = ({ children, label }) => (
  <span title={label} aria-label={label} className="flex h-12 w-24 flex-none items-center justify-center rounded-lg bg-white shadow-[0_2px_10px_rgba(0,0,0,0.06)] ring-1 ring-black/[0.04]">
    {children}
  </span>
);
const PAYMENT_TILES = [
  { key: "upi", label: "UPI", el: <span className="text-[17px] font-extrabold italic tracking-tight text-[#097939]">UPI<span className="text-[#ED752E]">›</span></span> },
  { key: "gpay", label: "Google Pay", el: <SiGooglepay className="h-7 w-14 text-[#3c4043]" /> },
  { key: "phonepe", label: "PhonePe", el: <SiPhonepe className="h-7 w-7 text-[#5F259F]" /> },
  { key: "paytm", label: "Paytm", el: <SiPaytm className="h-6 w-16 text-[#00BAF2]" /> },
  { key: "visa", label: "Visa", el: <FaCcVisa className="h-8 w-12 text-[#1A1F71]" /> },
  { key: "mc", label: "Mastercard", el: <FaCcMastercard className="h-8 w-12 text-[#EB001B]" /> },
  { key: "rupay", label: "RuPay", el: <span className="text-[16px] font-extrabold italic text-[#0B2D6B]">Ru<span className="text-[#F47920]">Pay</span></span> },
  { key: "nb", label: "Net Banking", el: <span className="text-[12px] font-semibold text-gray-700">Net Banking</span> },
];

export default function LandingHero() {
  const navigate = useNavigate();

  const joinExisting = () => {
    removeSecureItem("onboardingStep");
    navigate("/existing-companies");
  };

  return (
    <>
      <section className="relative overflow-hidden -mt-20 lg:-mt-24 pt-28 sm:pt-32 lg:pt-36 pb-12 md:pb-16" style={{ background: C.page }}>
        {/* Soft grey shape behind the product preview */}
        <svg aria-hidden="true" viewBox="0 0 600 600" className="pointer-events-none absolute -right-24 top-16 hidden lg:block w-[640px] xl:w-[720px] text-[#EDEDED]">
          <path fill="currentColor" d="M420 30c90 10 160 90 170 180s-40 150-20 230-40 140-150 150-170-60-250-70S10 470 20 380s90-110 110-190S330 20 420 30z" />
        </svg>

        <div className="relative mx-auto grid max-w-[1440px] grid-cols-1 items-center gap-12 px-5 sm:px-8 lg:grid-cols-[1.15fr_1fr] lg:px-12">
          {/* Copy */}
          <div>
            <motion.span
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#F1DC97] bg-[#FCF0C8] px-3.5 py-1.5 text-[12px] font-medium text-[#1a1a1a]"
            >
              <Sparkles className="h-3.5 w-3.5" /> Now AI-powered. Always checked by real experts.
            </motion.span>

            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: EASE }}
              className="mt-6 text-[clamp(32px,4.1vw,58px)] font-medium leading-[1.08] tracking-[-0.02em] text-[#1a1a1a]"
            >
              You <span style={{ color: C.orange }}>RUN</span> the business.
              <br />We&apos;ll build everything
              <br className="hidden sm:block" /> it stands on.
            </motion.h1>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.25, duration: 0.6 }}
              className="mt-5 max-w-[560px] text-[15px] md:text-[16px] leading-relaxed text-[#1a1a1a]/80"
            >
              India&apos;s first AI-powered partner for company registration, tax and legal work. Faster work, no missed
              deadlines, and a real expert behind every step.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.35, duration: 0.5, ease: EASE }}
              className="mt-8 flex flex-col sm:flex-row sm:items-center gap-5 sm:gap-8"
            >
              <button
                type="button"
                onClick={() => navigate("/startbusiness/services")}
                className="rounded-full bg-[#F5C518] px-8 py-4 text-[16px] font-semibold text-[#1a1a1a] shadow-[0_10px_24px_-8px_rgba(245,197,24,0.7)] transition hover:-translate-y-0.5 hover:shadow-[0_14px_28px_-8px_rgba(245,197,24,0.8)]"
              >
                Start Your Business
              </button>
              <button
                type="button"
                onClick={joinExisting}
                className="group inline-flex items-center gap-3 self-start sm:self-auto text-[17px] md:text-[19px] font-medium text-[#1a1a1a]"
              >
                <span className="relative flex h-3 w-3 items-center justify-center rounded-full border-2 border-[#F5C518]">
                  <span className="h-1 w-1 rounded-full bg-[#F5C518]" />
                </span>
                <span className="border-b-2 border-[#F5C518] pb-1 transition-colors group-hover:border-[#1a1a1a]">
                  Already have a company? Join us
                </span>
              </button>
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5, duration: 0.6 }}
              className="mt-7 flex items-center gap-3"
            >
              <div className="flex">
                {[["SK", "#FCE7A8"], ["AH", "#DCEAFE"], ["MK", "#F5C518"], ["•", "#1a1a1a"]].map(([t, bg], i) => (
                  <span
                    key={t}
                    className={`flex h-8 w-8 items-center justify-center rounded-full border-2 border-white text-[9px] font-semibold tracking-tight ${t === "•" ? "text-white" : "text-[#1a1a1a]"}`}
                    style={{ background: bg, marginLeft: i ? -8 : 0 }}
                  >
                    {t}
                  </span>
                ))}
              </div>
              <span className="text-[12px] text-[#1a1a1a]/75">
                <b className="font-semibold text-[#1a1a1a]">{FIGURES.businesses} businesses</b> already trust Bizpole
              </span>
            </motion.div>
          </div>

          {/* Product preview */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.9, ease: EASE }}
            className="relative mx-auto w-full max-w-[640px] sm:pb-20 lg:pb-10"
          >
            <div className="sm:mr-24 lg:mr-28"><DashboardWindow /></div>
            {/* Gentle float. A CSS animation on its own compositor layer
                (translate3d + will-change) moves the phone as one picture, so
                the text inside stays crisp instead of re-rendering and
                shimmering at every sub-pixel step. */}
            <style>{`
              @keyframes hero-phone-float {
                0%, 100% { transform: translate3d(0, 0, 0); }
                50% { transform: translate3d(0, -10px, 0); }
              }
              .hero-phone-float {
                animation: hero-phone-float 6s cubic-bezier(0.45, 0, 0.55, 1) infinite;
                will-change: transform;
                backface-visibility: hidden;
                -webkit-font-smoothing: antialiased;
              }
              @media (prefers-reduced-motion: reduce) { .hero-phone-float { animation: none; } }
            `}</style>
            <div className="hero-phone-float absolute -bottom-2 right-0 hidden sm:block lg:-bottom-10">
              <PhonePreview />
            </div>
          </motion.div>
        </div>
      </section>

      {/* Trusted by Indian businesses */}
      <section style={{ background: C.page }} className="pb-10 md:pb-14">
        <Reveal className="mx-auto grid max-w-[1280px] grid-cols-1 gap-8 px-5 sm:px-8 lg:grid-cols-[1.5fr_1fr_0.8fr_1.25fr] lg:items-start lg:px-12">
          <div>
            <h2 className="text-[24px] xl:text-[28px] font-bold tracking-tight text-[#1a1a1a] lg:whitespace-nowrap">Trusted by Indian businesses</h2>
            <p className="mt-3 border-l border-black/15 pl-4 text-[13px] leading-relaxed text-[#1a1a1a]/70 max-w-sm">
              Founders across India trust Bizpole to register, protect and look after their businesses.
            </p>
          </div>
          {STATS.map(({ value, label, sub, Icon }) => (
            <div key={label} className="flex items-end justify-between gap-4 border-black/15 lg:border-l lg:pl-6">
              <div>
                <div className="text-[30px] md:text-[34px] font-bold leading-none text-[#1a1a1a]">{value}</div>
                <div className="mt-2 text-[13px] font-semibold text-[#1a1a1a]">{label}</div>
                <div className="text-[12px] text-[#1a1a1a]/60">{sub}</div>
              </div>
              <Icon />
            </div>
          ))}
        </Reveal>
      </section>

      {/* Payment methods */}
      <section aria-label="Ways to pay" style={{ background: C.page }} className="overflow-hidden pb-14 md:pb-20">
        <style>{`
          @keyframes pay-marquee { from { transform: translateX(0); } to { transform: translateX(-50%); } }
          .pay-track { animation: pay-marquee 45s linear infinite; }
          .pay-track:hover { animation-play-state: paused; }
          @media (prefers-reduced-motion: reduce) { .pay-track { animation: none; } }
        `}</style>
        <ul className="pay-track flex w-max gap-6 sm:gap-10 py-2">
          {[...PAYMENT_TILES, ...PAYMENT_TILES, ...PAYMENT_TILES, ...PAYMENT_TILES].map((t, i) => (
            <li key={t.key + i} aria-hidden={i >= PAYMENT_TILES.length}>
              <Tile label={t.label}>{t.el}</Tile>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
