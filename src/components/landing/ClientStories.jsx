import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { fetchPublicReviews } from "../../api/customerReviewsApi";
import { Reveal } from "../Reveal";
import { C } from "./landingData";

// Reviews come from admin Settings → Customer Reviews (no photo → initials).
const initialsOf = (name = "") =>
  name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");

function StoryCard({ item, featured }) {
  return (
    <article
      className={`flex h-full flex-col gap-5 rounded-[22px] p-7 transition-colors duration-500 ${featured ? "" : "bg-white"}`}
      style={featured ? { background: C.mustard } : undefined}
    >
      <div className="flex items-center gap-4">
        {item.img ? (
          <img src={item.img} alt={item.name} loading="lazy" className="h-14 w-14 flex-none rounded-full object-cover" />
        ) : (
          <span
            aria-hidden="true"
            className={`flex h-14 w-14 flex-none items-center justify-center rounded-full text-[17px] font-semibold ${featured ? "bg-[#FFF3D1] text-[#1a1a1a]" : "bg-[#2A2A2A] text-white"}`}
          >
            {initialsOf(item.name)}
          </span>
        )}
        <div className="min-w-0">
          <div className={`truncate text-[18px] font-bold ${featured ? "text-white" : "text-[#1a1a1a]"}`}>{item.name}</div>
          {item.role && <div className={`truncate text-[13px] ${featured ? "text-white/90" : "text-[#1a1a1a]/75"}`}>{item.role}</div>}
        </div>
      </div>
      <p className={`text-[13px] leading-[1.9] ${featured ? "text-white/95" : "text-[#1a1a1a]/80"}`}>{item.text}</p>
      {item.services && (
        <span className={`mt-auto text-[11px] font-medium ${featured ? "text-[#1a1a1a]/70" : "text-[#1a1a1a]/45"}`}>{item.services}</span>
      )}
    </article>
  );
}

export default function ClientStories() {
  const [reviews, setReviews] = useState([]);

  useEffect(() => {
    let alive = true;
    fetchPublicReviews().then((rows) => {
      if (!alive) return;
      setReviews(rows.map((r) => ({
        name: r.ClientName,
        role: r.CompanyName,
        services: r.ServicesTaken,
        img: r.PhotoUrl,
        text: r.ReviewText,
      })));
    });
    return () => { alive = false; };
  }, []);

  // Nothing published yet (or the API is unreachable) → hide the section.
  if (reviews.length === 0) return null;
  return <Stories reviews={reviews} />;
}

function Stories({ reviews }) {
  const trackRef = useRef(null);
  const [active, setActive] = useState(0);

  const step = () => {
    const el = trackRef.current;
    const card = el?.firstElementChild;
    if (!card) return 0;
    return card.getBoundingClientRect().width + parseFloat(getComputedStyle(el).columnGap || "0");
  };

  const go = (dir) => {
    const el = trackRef.current;
    if (!el) return;
    const next = Math.min(Math.max(active + dir, 0), reviews.length - 1);
    el.scrollTo({ left: next * step(), behavior: "smooth" });
  };

  const onScroll = () => {
    const s = step();
    if (s) setActive(Math.round(trackRef.current.scrollLeft / s));
  };

  const atStart = active <= 0;
  const atEnd = active >= reviews.length - 1;

  return (
    <section className="overflow-hidden bg-black py-16 md:py-24">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-12">
        <Reveal className="flex flex-col justify-between gap-8 md:flex-row md:items-center">
          <div>
            <span className="text-[12px] font-medium" style={{ color: C.coral }}>Client stories</span>
            <h2 className="mt-3 text-[clamp(30px,4vw,50px)] font-bold leading-[1.1] tracking-[-0.02em] text-white">
              Don&apos;t take our word for it.
              <span className="block" style={{ color: C.coral }}>Hear it from founders.</span>
            </h2>
            <p className="mt-3 text-[13px] text-white/85">Real words from real Bizpole clients.</p>
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => go(-1)}
              disabled={atStart}
              aria-label="Previous story"
              className="flex h-14 w-14 items-center justify-center rounded-full bg-white text-[#1a1a1a] transition hover:scale-105 disabled:cursor-default disabled:text-[#1a1a1a]/30 disabled:hover:scale-100"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              disabled={atEnd}
              aria-label="Next story"
              className="flex h-14 w-14 items-center justify-center rounded-full bg-[#F5C518] text-white transition hover:scale-105 disabled:cursor-default disabled:opacity-40 disabled:hover:scale-100"
            >
              <ArrowRight className="h-5 w-5" />
            </button>
          </div>
        </Reveal>
      </div>

      {/* Track: starts in line with the heading, peeks past the right edge */}
      <div
        ref={trackRef}
        onScroll={onScroll}
        className="mt-10 flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-smooth pb-2 pl-[max(20px,calc((100vw-1280px)/2+48px))] pr-5"
        style={{ scrollPaddingLeft: "max(20px, calc((100vw - 1280px) / 2 + 48px))" }}
      >
        {reviews.map((item, i) => (
          <div key={`${item.name}-${i}`} className="w-[85vw] max-w-[400px] flex-none snap-start sm:w-[400px]">
            <StoryCard item={item} featured={i === active} />
          </div>
        ))}
        {/* lets the last card scroll to the start position */}
        <div aria-hidden="true" className="w-[40vw] flex-none" />
      </div>
    </section>
  );
}
