// Coded phone mockups of the Bizpole One app (moved from the old home
// FocusSection): used by the home page app section.

// Phone frame matching the design: black bezel, notch, 9:41 status bar.
export const Phone = ({ children, className = "", tall = false }) => (
  <div className={`flex-none rounded-[30px] bg-[#1a1a1a] p-[5px] shadow-2xl ${tall ? "w-[176px] sm:w-[200px]" : "w-[150px] sm:w-[170px]"} ${className}`}>
    <div className={`relative rounded-[25px] bg-white overflow-hidden flex flex-col ${tall ? "h-[360px] sm:h-[410px]" : "h-[300px] sm:h-[345px]"}`}>
      <span className="absolute top-[6px] left-1/2 -translate-x-1/2 h-[14px] w-[56px] rounded-full bg-[#1a1a1a] z-20" />
      <div className="flex items-center justify-between px-4 pt-[7px] text-[7px] font-semibold text-[#1a1a1a] relative z-10">
        <span>9:41</span>
        <span className="flex items-center gap-[3px]">
          <span className="flex items-end gap-[1px]">{[3, 4, 5, 6].map((h) => <span key={h} className="w-[1.5px] bg-[#1a1a1a]" style={{ height: h }} />)}</span>
          <span className="h-[5px] w-[9px] rounded-[1.5px] border border-[#1a1a1a]" />
        </span>
      </div>
      {children}
    </div>
  </div>
);

const Logo = ({ size = "h-7 sm:h-8" }) => (
  <img src="/Images/image.png" alt="" className={`${size} w-auto mx-auto mix-blend-multiply`} />
);

// Left: "Let's talk business!" — new vs existing company, yellow wave at the bottom.
export const StartScreen = () => (
  <div className="relative flex-1 flex flex-col px-3 pt-4">
    <Logo />
    <div className="mt-4 text-[13px] sm:text-[14px] font-extrabold text-center text-[#1a1a1a]">Let's talk business!</div>
    <p className="mt-1 text-[6.5px] text-center text-gray-500 leading-snug px-1">
      To begin this journey, tell us what type of account you'd be opening.
    </p>
    <div className="mt-3 space-y-2">
      {[
        ["Start a New Company", "Perfect for entrepreneurs starting their first business venture"],
        ["Onboard Existing company", "Own or belong to a company, this is for you"],
      ].map(([title, sub]) => (
        <div key={title} className="rounded-lg bg-[#F5C518] px-2 py-2 text-center">
          <div className="text-[7.5px] font-bold text-[#1a1a1a]">{title}</div>
          <div className="text-[6px] text-[#1a1a1a]/70 leading-snug">{sub}</div>
        </div>
      ))}
    </div>
    <svg className="absolute left-0 right-0 bottom-0 w-full h-[22%]" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 14 C30 34 70 34 100 10 V40 H0 Z" fill="#F5C518" />
    </svg>
  </div>
);

// Centre: avatar + "One Dashboard to Manage all Your businesses" + Sign In / Start Building.
export const WelcomeScreen = () => (
  <div className="relative flex-1 flex flex-col pt-4">
    <Logo size="h-8 sm:h-10" />
    <img
      src="/Images/focus-avatar.png"
      alt=""
      className="mx-auto mt-2 w-[64%] h-auto mix-blend-multiply"
    />
    <div className="absolute left-0 right-0 bottom-0 h-[44%] bg-[#F5C518] rounded-tl-[34px] rounded-tr-[10px] flex flex-col px-3 pt-4 pb-3">
      <div className="text-[12px] sm:text-[14px] font-extrabold text-center leading-tight text-[#1a1a1a]">
        One Dashboard to Manage all Your businesses
      </div>
      <div className="mt-auto flex items-center justify-between text-[8px] sm:text-[9px] font-semibold text-[#1a1a1a]">
        <span>Sign In</span>
        <span className="h-8 w-8 sm:h-9 sm:w-9 rounded-full bg-white ring-4 ring-white/50 flex items-center justify-center text-[#F5A300] text-sm">→</span>
        <span>Start Building</span>
      </div>
    </div>
  </div>
);

// Right: "Choose Your Business Type" on a yellow panel + "confused?" quiz bar.
export const BusinessTypeScreen = () => (
  <div className="relative flex-1 flex flex-col pt-4">
    <Logo />
    <div className="absolute left-0 right-0 bottom-0 top-[23%] bg-[#F5C518] rounded-tl-[30px] flex flex-col px-2.5 pt-2.5 gap-0">
      <div className="text-[10px] sm:text-[11px] font-extrabold text-center text-[#1a1a1a]">Choose Your Business Type</div>
      <p className="text-[5.5px] text-center text-[#1a1a1a]/70 leading-snug px-2 mt-0.5">
        Select the business structure that best suits your needs and goals.
      </p>
      <div className="mt-1.5 space-y-[4px] px-1">
        {["Private limited", "Limited Liability Partnership", "Partnership", "Solo entrepreneur", "Sole Proprietorship", "Trust"].map((t) => (
          <div key={t} className="rounded-full bg-white py-[4px] text-center text-[6px] font-medium text-[#1a1a1a]">{t}</div>
        ))}
      </div>
      <div className="mt-auto -mx-2.5 relative bg-[#1a1a1a] rounded-t-xl px-3 pt-3 pb-2.5 translate-y-0">
        <span className="absolute -top-2 right-2 rounded-full bg-white px-2 py-[3px] text-[6px] font-semibold text-[#1a1a1a]">Take Quiz</span>
        <div className="text-[8px] font-bold text-white">confused ?</div>
        <div className="text-[5.5px] text-white/70">We're here to help! Your solution's just a page away.</div>
      </div>
    </div>
  </div>
);
