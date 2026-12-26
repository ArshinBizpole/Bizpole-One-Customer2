import { useNavigate } from "react-router-dom";
import { ArrowRight, Phone, Mail } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { removeSecureItem } from "../../utils/secureStorage";
import { Reveal } from "../Reveal";
import { C, CONTACT, FIGURES } from "./landingData";

// Faint concentric arcs on both sides of the band (design).
const Arcs = ({ className }) => (
  <svg aria-hidden="true" viewBox="0 0 300 300" className={`pointer-events-none absolute h-[340px] w-[340px] ${className}`} fill="none" stroke="#1a1a1a" strokeOpacity="0.09">
    {[60, 95, 130, 165].map((r) => <circle key={r} cx="150" cy="150" r={r} />)}
  </svg>
);

export default function FinalCta() {
  const navigate = useNavigate();

  return (
    <section className="py-14 md:py-20" style={{ background: C.page }}>
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8 lg:px-12">
        <Reveal className="relative overflow-hidden rounded-[28px] px-6 py-12 text-center sm:px-10 md:py-16" style={{ background: C.mustard }}>
          <Arcs className="-left-40 -top-28" />
          <Arcs className="-right-40 -bottom-24" />

          <div className="relative">
            <h2 className="mx-auto max-w-[760px] text-balance text-[clamp(28px,3.6vw,44px)] font-bold leading-[1.1] tracking-[-0.02em] text-[#1a1a1a]">
              Ready to build what your business stands on?
            </h2>
            <p className="mt-3 text-[14px] text-[#1a1a1a]/85">Talk to a Bizpole expert today. We reply within 2 working hours.</p>

            <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => navigate("/startbusiness/services")}
                className="inline-flex items-center gap-2 rounded-lg bg-[#1a1a1a] px-6 py-3.5 text-[14px] font-semibold text-white transition hover:bg-black"
              >
                Start your business <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => { removeSecureItem("onboardingStep"); navigate("/existing-companies"); }}
                className="rounded-lg border-2 border-[#1a1a1a]/70 bg-[#F6DC8E]/60 px-6 py-3 text-[14px] font-semibold text-[#1a1a1a] transition hover:bg-[#F6DC8E]"
              >
                Already have a company? Join us
              </button>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[13px] text-[#1a1a1a]">
              <a href={CONTACT.phoneHref} className="inline-flex items-center gap-1.5 hover:underline"><Phone className="h-3.5 w-3.5" /> {CONTACT.phoneDisplay}</a>
              <span className="hidden h-4 w-px bg-[#1a1a1a]/25 sm:block" />
              <a href={CONTACT.whatsappHref} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 hover:underline"><FaWhatsapp className="h-3.5 w-3.5" /> WhatsApp us</a>
              <span className="hidden h-4 w-px bg-[#1a1a1a]/25 sm:block" />
              <a href={`mailto:${CONTACT.email}`} className="inline-flex items-center gap-1.5 hover:underline"><Mail className="h-3.5 w-3.5" /> {CONTACT.email}</a>
            </div>

            <ul className="mt-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[12px] text-[#1a1a1a]/80">
              {[
                [FIGURES.businesses, "businesses served"],
                [FIGURES.offices, "offices"],
                [FIGURES.caCs, "CAs and CSs"],
                [FIGURES.lawyers, "lawyers"],
              ].map(([n, label], i) => (
                <li key={label} className="flex items-center gap-3">
                  {i > 0 && <span className="h-1 w-1 rounded-full bg-[#EC5F4C]" />}
                  <span><b className="font-semibold text-[#1a1a1a]">{n}</b> {label}</span>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
