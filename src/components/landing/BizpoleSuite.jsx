import { useNavigate } from "react-router-dom";
import { ArrowRight, Sparkles } from "lucide-react";
import { JOURNL_URL, openExternal } from "../../utils/externalLinks";
import { useProducts, productLink } from "../../hooks/useProducts";
import { RevealGroup, RevealItem, Reveal } from "../Reveal";
import { C } from "./landingData";

// Logos drawn as wordmarks where no image file exists.
const JournlMark = () => (
  <span className="flex items-center gap-2">
    <img src="/Images/platforms/journl.jpg" alt="" className="h-9 w-9 rounded-full" />
    <span className="text-[28px] font-semibold tracking-tight text-[#14323A]">JournL</span>
  </span>
);
const CompassMark = () => (
  <span className="flex items-center gap-1.5">
    <img src="/Images/platforms/compass.jpg" alt="" className="h-9 w-9" />
    <span className="leading-none">
      <span className="block text-[26px] font-semibold tracking-tight text-[#1a1a1a]">ompass</span>
      <span className="block text-right text-[7px] text-[#1a1a1a]/60">A Bizpole Company</span>
    </span>
  </span>
);
const LearningMark = () => (
  <span className="flex items-center gap-2">
    <img src="/Images/logo.webp" alt="" className="h-9 w-auto" />
    <span className="border-l border-black/20 pl-2 leading-tight">
      <span className="block rounded bg-[#EB6A3A] px-1.5 text-[10px] font-semibold text-white">Learning</span>
      <span className="block text-[10px] font-medium text-[#1a1a1a]/70">Fin Academy</span>
    </span>
  </span>
);
const BizpoleMark = () => <img src="/Images/logo.webp" alt="" className="h-12 w-auto" />;

const SUITE = [
  { key: "one", category: "Business setup", name: "Bizpole One", desc: "Start, run and grow your business with end-to-end support.", Mark: BizpoleMark, color: "#E3B93A", tint: "#FBEFC6", to: "/bizpoleone" },
  { key: "journl", category: "Accounting", name: "Journl", desc: "Run your accounting, GST, billing and reports in one place.", Mark: JournlMark, color: "#2A9D8F", tint: "#CDEBE6", match: /journl/i, fallback: JOURNL_URL },
  { key: "compass", category: "CRM and sales", name: "Compass", desc: "Manage leads, follow-ups and the entire sales cycle in one place.", Mark: CompassMark, color: "#3346B8", tint: "#D8DDF6", match: /compass/i },
  { key: "learning", category: "Skills and learning", name: "Bizpole Learning", desc: "Learn practical skills to grow your career or business.", Mark: LearningMark, color: "#EB6A3A", tint: "#FBDCCF", match: /learning|academy/i },
];

export default function BizpoleSuite() {
  const navigate = useNavigate();
  const { items } = useProducts();

  return (
    <section id="bizpole-suite" className="scroll-mt-6 bg-white py-16 md:py-24">
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8 lg:px-12">
        <Reveal className="text-center">
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: C.coral }}>The Bizpole Suite</span>
          <h2 className="mt-3 text-[clamp(30px,4vw,50px)] font-semibold leading-[1.1] tracking-[-0.02em] text-[#1a1a1a]">
            One group.
            <span className="block" style={{ color: C.coral }}>Everything your business needs.</span>
          </h2>
          <p className="mt-4 text-[13px] text-[#1a1a1a]/70">Four products from one team. Use what you need today and add more as you grow.</p>
        </Reveal>

        <RevealGroup className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {SUITE.map((p) => {
            const link = p.to ? "" : productLink(items, p.match) || p.fallback || "";
            const live = Boolean(p.to || link);
            const go = () => (p.to ? navigate(p.to) : link && openExternal(link));
            const Mark = p.Mark;
            return (
              <RevealItem key={p.key} className="flex flex-col">
                <button
                  type="button"
                  onClick={go}
                  disabled={!live}
                  className="group flex flex-1 flex-col overflow-hidden rounded-xl bg-[#FBF6EA] pl-4 pt-4 text-left transition enabled:hover:-translate-y-1 enabled:hover:shadow-lg disabled:cursor-default"
                >
                  <span className="text-[11px] text-[#1a1a1a]/70">{p.category}</span>
                  <span className="mt-0.5 text-[17px] font-bold text-[#1a1a1a]">{p.name}</span>
                  <span className="mt-2 min-h-[54px] pr-4 text-[12px] leading-relaxed text-[#1a1a1a]/75">{p.desc}</span>
                  {/* Product window */}
                  <span className="relative mt-4 block overflow-hidden rounded-tl-lg bg-white shadow-[0_-4px_20px_rgba(0,0,0,0.06)]">
                    <span className="flex gap-1 bg-[#1F3B36] px-2.5 py-1.5">
                      {[0, 1, 2].map((i) => <span key={i} className="h-1.5 w-1.5 rounded-full bg-white/40" />)}
                    </span>
                    <span className="flex h-[120px] items-center justify-center px-3"><Mark /></span>
                    <span className="block px-3 pb-3 pt-8" style={{ background: `linear-gradient(to bottom, #fff, ${p.tint})` }}>
                      <span className="flex items-center gap-2 rounded-full bg-white/90 px-1.5 py-1.5 text-[11px] text-[#1a1a1a]/60 shadow-sm">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full text-white" style={{ background: p.color }}>
                          <Sparkles className="h-3 w-3" />
                        </span>
                        Ask me anything
                      </span>
                    </span>
                  </span>
                </button>
                {live ? (
                  <button
                    type="button"
                    onClick={go}
                    className="mt-3 flex items-center justify-between border-b-2 pb-1.5 text-[13px] font-semibold text-[#1a1a1a]"
                    style={{ borderColor: p.color }}
                  >
                    Visit {p.name} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </button>
                ) : (
                  <span className="mt-3 flex items-center justify-between border-b-2 pb-1.5 text-[13px] font-semibold text-[#1a1a1a]/50" style={{ borderColor: `${p.color}55` }}>
                    {p.name} <span className="text-[11px] font-medium">Coming soon</span>
                  </span>
                )}
              </RevealItem>
            );
          })}
        </RevealGroup>
      </div>
    </section>
  );
}
