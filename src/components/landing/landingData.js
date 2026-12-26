// Shared colours, contact details and headline figures for the home page
// (design: "Landing Page", Dec 2026). Change a number here and every section
// that quotes it follows.

export const C = {
  ink: "#1A1A1A",
  yellow: "#F5C518", // buttons, accents (same as the rest of the site)
  mustard: "#EBC24B", // large yellow cards / CTA band
  coral: "#EC5F4C", // second line of headings, eyebrows
  orange: "#E8791A", // "RUN" in the hero
  cream: "#F6F2EA", // journey section, soft panels
  page: "#FAFAF8", // default section background
};

// Marketing figures as given in the design.
export const FIGURES = {
  businesses: "25,000+",
  offices: "12+",
  experts: "300+",
  caCs: "20+",
  lawyers: "8+",
};

export const CONTACT = {
  phoneDisplay: "+91 95399 95533",
  phoneHref: "tel:+919539995533",
  whatsappHref: "https://wa.me/919539995533",
  email: "info@bizpole.in",
};

// Top announcement bar (home page only).
// endsAt: ISO time the offer ends, e.g. "2027-01-31T23:59:59+05:30". The
// countdown shows only when it is set, and the bar hides itself once it passes.
export const LAUNCH_OFFER = {
  enabled: true,
  text: "Grand Launch Offer! Get up to 40% OFF on All Business Solutions. Limited Time Only!",
  cta: "Explore Offer",
  to: "/services",
  endsAt: null,
};

// Android app (Play Store). Set VITE_ANDROID_APP_URL per environment; until it
// is set the Download button opens the Bizpole One page instead.
export const ANDROID_APP_URL = import.meta.env.VITE_ANDROID_APP_URL || "";
