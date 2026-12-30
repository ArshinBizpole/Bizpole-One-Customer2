import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check, X } from "lucide-react";
import laptopPhoto from "../../assets/images/startbusiness-hero.jpg";
import { Reveal } from "../Reveal";
import { C } from "./landingData";

// "Starting a business is hard enough": a toggle between the usual
// consultant experience and the Bizpole one (design: Frame 1410128937).
//
// Photos: drop the design's two photos at
//   public/Images/why/with-bizpole.jpg      (woman in yellow, smiling at laptop)
//   public/Images/why/usual-consultant.jpg  (stressed woman at laptop)
// Until a file is there, the Bizpole side shows the existing laptop photo and
// the consultant side shows a stalled-chat card in the same frame.
const MODES = {
  usual: {
    tab: "A usual consultant",
    headline: "You still end up managing the work yourself.",
    card: "#FBE9E7",
    numberColor: C.coral,
    divider: "border-[#EC5F4C]/15",
    photo: "/Images/why/usual-consultant.jpg",
    photoAlt: "A founder stressed while chasing her consultant",
    badge: "A USUAL CONSULTANT",
    badgeCls: "bg-[#EC5F4C] text-white",
    stats: [
      ["4+", "people to deal with"],
      ["?", "what the final bill will be"],
      ["Late", "is when you hear about deadlines"],
    ],
    points: [
      ["A different person for each job", "Company, tax and trademark often go to different people."],
      ["Price that changes midway", "The quote can grow as new work comes up."],
      ["Same papers asked for again", "You send the same documents more than once."],
      ["Chasing for updates", "You call and wait to hear where things stand."],
      ["Deadlines you hear about late", "Nobody reminds you before the date."],
      ["Hard to reach", "Replies can take days, with no promised time."],
    ],
  },
  bizpole: {
    tab: "With Bizpole",
    headline: "Meet your own expert. They handle it, you run the business.",
    card: C.mustard,
    numberColor: "#FFFFFF",
    divider: "border-white/40",
    photo: "/Images/why/with-bizpole.jpg",
    photoAlt: "A Bizpole client smiling while working on her laptop",
    fallback: laptopPhoto,
    badge: "WITH BIZPOLE",
    badgeCls: "bg-[#FCEBC0] text-[#1a1a1a]",
    stats: [
      ["1", "expert who owns your case"],
      ["1", "fixed price, told upfront"],
      ["0", "missed deadlines"],
    ],
    points: [
      ["One partner for everything", "Registration, tax, filings and legal work together."],
      ["One fixed price", "What we quote is what you pay."],
      ["Upload your papers once", "They stay safe in your document locker."],
      ["Live tracking on your phone", "See every step, any time."],
      ["A reminder before every deadline", "Your expert acts before the date."],
      ["Replies within 2 working hours", "A real person, not a ticket number."],
    ],
  },
};

// Stand-in for the consultant photo until the file is added.
const StalledChat = () => (
  <div className="flex h-full w-full flex-col justify-center gap-1.5 bg-white p-3 text-[10px]">
    {[
      ["me", "Any update on my GST?"],
      ["them", "Will call you back."],
      ["me", "Following up again 🙏"],
      ["them", "Send the PAN copy again."],
    ].map(([who, text], i) => (
      <div key={i} className={`flex ${who === "me" ? "justify-end" : ""}`}>
        <span className={`max-w-[88%] rounded-xl px-2 py-1 ${who === "me" ? "rounded-br-sm bg-[#1a1a1a] text-white" : "rounded-bl-sm bg-[#F1ECE8] text-[#1a1a1a]"}`}>{text}</span>
      </div>
    ))}
  </div>
);

const Photo = ({ m }) => {
  // Remember which modes' photo files are missing, so switching tabs doesn't retry.
  const [failed, setFailed] = useState(false);
  const src = failed ? m.fallback : m.photo;
  return (
    <div className="relative">
      <div className="aspect-[16/15] w-full overflow-hidden rounded-[20px] bg-[#F4F1EC] shadow-[0_18px_40px_-18px_rgba(0,0,0,0.35)]">
        {src ? (
          <img
            src={src}
            alt={m.photoAlt}
            loading="lazy"
            onError={() => setFailed(true)}
            className={`h-full w-full object-cover ${failed ? "object-[30%_center]" : "object-center"}`}
          />
        ) : (
          <StalledChat />
        )}
      </div>
      <span className={`absolute -bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-xl px-6 py-3.5 text-[12px] font-semibold tracking-wide shadow-md ${m.badgeCls}`}>
        {m.badge}
      </span>
    </div>
  );
};

export default function WhyBizpole() {
  const [mode, setMode] = useState("bizpole");
  const m = MODES[mode];
  const isBizpole = mode === "bizpole";
  const reduce = useReducedMotion();
  // Card slides in from the left, photo from the right: on first view and on every tab switch.
  const EASE = [0.22, 1, 0.36, 1];
  // Driven by the block below (initial="hidden" whileInView="show"): the card itself
  // starts mostly off-screen, so it cannot watch its own visibility.
  const slide = (x, delay = 0) =>
    reduce
      ? {}
      : { variants: { hidden: { x, opacity: 0 }, show: { x: 0, opacity: 1, transition: { duration: 0.8, delay, ease: EASE } } } };

  return (
    <section className="overflow-hidden bg-white py-16 md:py-24">
      <Reveal className="mx-auto max-w-[1280px] px-5 text-center sm:px-8 lg:px-12">
        <span className="inline-block rounded-full bg-[#FDE4DF] px-4 py-1.5 text-[11px] font-medium text-[#D9503C]">Why founders pick Bizpole</span>
        <h2 className="mt-5 text-[clamp(28px,3.6vw,44px)] font-semibold leading-tight tracking-[-0.02em] text-[#1a1a1a]">
          Starting a business is hard enough.
          <span className="block" style={{ color: C.coral }}>The paperwork shouldn&apos;t be.</span>
        </h2>
        <p className="mt-3 text-[13px] text-[#1a1a1a]/70">Most founders hire a consultant. Here is how Bizpole is different.</p>

        <div role="tablist" aria-label="Compare" className="mt-6 inline-flex rounded-full bg-white p-1 shadow-[0_4px_18px_rgba(0,0,0,0.08)] ring-1 ring-black/5">
          {Object.entries(MODES).map(([key, v]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={mode === key}
              onClick={() => setMode(key)}
              className={`rounded-full px-5 py-2 text-[12px] font-semibold transition ${mode === key ? "bg-[#1a1a1a] text-white" : "text-[#1a1a1a] hover:bg-black/5"}`}
            >
              {v.tab}
            </button>
          ))}
        </div>
      </Reveal>

      <AnimatePresence mode="wait">
        <motion.div
          key={mode}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.25 }}
          exit={{ opacity: 0, transition: { duration: 0.15 } }}
          className="mt-12 px-5 sm:px-8 lg:px-0"
        >
          <div className="relative mx-auto max-w-[1280px] lg:px-12">
            {/* Card colour: runs off the left edge of the screen and stops just
                past the middle of the photo, rounded on the right only. */}
            <motion.div
              {...slide(-700)}
              aria-hidden
              className="absolute inset-y-0 -left-[100vw] right-[58%] hidden rounded-r-[56px] lg:block"
              style={{ background: m.card }}
            />

            <div className="relative grid grid-cols-1 lg:grid-cols-[minmax(0,31fr)_minmax(0,22fr)_minmax(0,47fr)] lg:grid-rows-[auto_1fr] lg:items-start lg:pb-24 lg:pt-16">
              {/* On mobile this wrapper is the card; on desktop its children sit in the grid. */}
              <motion.div {...slide(-80)} className="rounded-[32px] px-7 py-10 sm:px-10 lg:contents" style={{ background: m.card }}>
              <h3 className="text-[24px] font-bold leading-snug text-[#1a1a1a] md:text-[28px] lg:col-span-2 lg:col-start-1 lg:row-start-1 lg:max-w-[440px] lg:self-start">
                {m.headline}
              </h3>

              <ul className={`mt-8 border-t lg:col-start-1 lg:row-start-2 lg:mt-14 lg:pr-4 ${m.divider}`}>
                {m.stats.map(([n, label]) => (
                  <li key={label} className={`flex items-center border-b py-3.5 ${m.divider}`}>
                    <span className="w-[86px] flex-none text-[30px] font-bold leading-none" style={{ color: m.numberColor }}>{n}</span>
                    <span className={`border-l pl-4 text-[13px] text-[#1a1a1a]/85 ${m.divider}`}>{label}</span>
                  </li>
                ))}
              </ul>

              {/* Photo: beside the stats, straddling the card's right edge */}
              <motion.div {...slide(220, 0.25)} className="mx-auto mt-10 w-[78%] max-w-[300px] sm:w-[60%] lg:col-start-2 lg:row-start-2 lg:mx-0 lg:mt-6 lg:w-full lg:max-w-none">
                <Photo key={mode} m={m} />
              </motion.div>
              </motion.div>

              {/* Points, centred on the card's height */}
              <ul className="mt-10 lg:col-start-3 lg:row-span-2 lg:row-start-1 lg:mt-0 lg:self-center lg:pl-10">
            {m.points.map(([title, sub], i) => (
              <li
                key={title}
                className={`flex items-start gap-4 ${isBizpole ? "py-2.5" : `py-3.5 ${i < m.points.length - 1 ? "border-b border-black/[0.07]" : ""}`}`}
              >
                <span className={`mt-0.5 flex h-6 w-6 flex-none items-center justify-center rounded-full ${isBizpole ? "bg-[#7CB342]" : "bg-[#EC5F4C]"}`}>
                  {isBizpole ? <Check className="h-3.5 w-3.5 text-white" strokeWidth={3} /> : <X className="h-3.5 w-3.5 text-white" strokeWidth={3} />}
                </span>
                <div>
                  <div className="text-[16px] font-semibold text-[#1a1a1a]">{title}</div>
                  <div className="text-[13px] text-[#1a1a1a]/65">{sub}</div>
                </div>
              </li>
            ))}
          </ul>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </section>
  );
}
