import { useNavigate } from "react-router-dom";
import { Activity, Bell, Lock, MessageSquare, Search, CreditCard } from "lucide-react";
import { SiAndroid, SiApple } from "react-icons/si";
import { Reveal, RevealGroup, RevealItem } from "../Reveal";
import { Phone, StartScreen, WelcomeScreen, BusinessTypeScreen } from "./PhoneMockups";
import { C, ANDROID_APP_URL } from "./landingData";

const FEATURES = [
  { Icon: Activity, title: "Live tracking", desc: "See each step as it happens, with the promised date." },
  { Icon: Bell, title: "Deadline reminders", desc: "A nudge before every due date." },
  { Icon: Lock, title: "Safe document locker", desc: "Upload once. View and download any time." },
  { Icon: MessageSquare, title: "Chat with your expert", desc: "Message your own expert from anywhere." },
  { Icon: Search, title: "Brand name check", desc: "See if your brand name is free in seconds." },
  { Icon: CreditCard, title: "Payments and bills", desc: "Pay each step and download your invoices." },
];

export default function AppShowcase() {
  const navigate = useNavigate();

  const openAndroid = () => {
    if (ANDROID_APP_URL) window.open(ANDROID_APP_URL, "_blank", "noopener,noreferrer");
    else navigate("/bizpoleone");
  };

  // Signed in → straight to the dashboard; otherwise the navbar opens the sign-in modal.
  const signIn = () => navigate(localStorage.getItem("token") ? "/dashboard/bizpoleone" : "/?signin=1");

  return (
    <section className="bg-white py-16 md:py-24">
      <div className="mx-auto grid max-w-[1280px] grid-cols-1 items-center gap-12 px-5 sm:px-8 lg:grid-cols-[1fr_1.1fr] lg:gap-16 lg:px-12">
        {/* Phones */}
        <Reveal className="relative flex items-center justify-center overflow-hidden rounded-[28px] py-12 sm:py-16" style={{ background: "#F7F7F5" }}>
          <span aria-hidden="true" className="absolute left-1/2 top-1/2 aspect-square w-[95%] max-w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#FCEFC7]" />
          <span aria-hidden="true" className="absolute left-1/2 top-1/2 aspect-square w-[70%] max-w-[380px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#F8E3A0]/70 blur-2xl" />
          <Phone className="relative -mr-4 translate-y-5 -rotate-3"><StartScreen /></Phone>
          <Phone tall className="relative z-10"><WelcomeScreen /></Phone>
          <Phone className="relative -ml-4 translate-y-5 rotate-3"><BusinessTypeScreen /></Phone>
        </Reveal>

        {/* Pitch */}
        <div>
          <Reveal>
            <span className="text-[12px] font-medium" style={{ color: C.coral }}>Bizpole One App · Live on Android</span>
            <h2 className="mt-3 text-[clamp(30px,3.8vw,48px)] font-bold leading-[1.1] tracking-[-0.02em] text-[#141B34]">
              Your whole business,
              <span className="block" style={{ color: C.coral }}>in your pocket.</span>
            </h2>
            <p className="mt-4 max-w-lg text-[14px] leading-relaxed text-[#1a1a1a]/65">
              The same dashboard you use on the website, now on your phone. Look after every company you run with one login.
            </p>
          </Reveal>

          <RevealGroup className="mt-7 grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
            {FEATURES.map(({ Icon, title, desc }) => (
              <RevealItem key={title} className="flex items-start gap-3.5">
                <span className="flex h-10 w-10 flex-none items-center justify-center rounded-xl border border-[#F1DC97] bg-[#FFF8E1]">
                  <Icon className="h-4.5 w-4.5 text-[#1a1a1a]" />
                </span>
                <div>
                  <div className="text-[14px] font-semibold text-[#1a1a1a]">{title}</div>
                  <div className="text-[12px] text-[#1a1a1a]/60">{desc}</div>
                </div>
              </RevealItem>
            ))}
          </RevealGroup>

          <Reveal className="mt-9 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={openAndroid}
              className="inline-flex items-center gap-3 rounded-full bg-[#1a1a1a] px-6 py-3 text-left text-white transition hover:bg-black"
            >
              <SiAndroid className="h-5 w-5" />
              <span className="leading-tight">
                <span className="block text-[9px] text-white/70">Download for</span>
                <span className="block text-[15px] font-semibold">Android</span>
              </span>
            </button>
            <span className="inline-flex cursor-default items-center gap-3 rounded-full border border-black/15 px-6 py-3 text-[#1a1a1a]" aria-disabled="true">
              <SiApple className="h-5 w-5" />
              <span className="leading-tight">
                <span className="block text-[9px] text-[#1a1a1a]/60">iPhone app</span>
                <span className="block text-[15px] font-semibold">Coming soon</span>
              </span>
            </span>
            <button
              type="button"
              onClick={signIn}
              className="ml-1 border-b-2 border-[#F5C518] pb-1 text-[14px] font-semibold text-[#1a1a1a] hover:border-[#1a1a1a] transition-colors"
            >
              Sign in to your dashboard →
            </button>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
