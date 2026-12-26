import { FaFacebookF, FaLinkedinIn, FaInstagram, FaYoutube } from "react-icons/fa";
import { MapPin } from "lucide-react";
import { Link } from "react-router-dom";
import { JOURNL_URL } from "../utils/externalLinks";
import { useProducts, productLink } from "../hooks/useProducts";
import { CONTACT } from "./landing/landingData";

// Social links as published on https://www.bizpole.in/.
const SOCIAL_LINKS = [
  { href: "https://www.linkedin.com/company/56406685/", label: "LinkedIn", icon: FaLinkedinIn },
  { href: "https://www.instagram.com/bizpole_/", label: "Instagram", icon: FaInstagram },
  { href: "https://www.youtube.com/@bizpole3483", label: "YouTube", icon: FaYoutube },
  { href: "https://www.facebook.com/bizpolebusinessconsulting", label: "Facebook", icon: FaFacebookF },
];

// `href` = static landing page, `to` = in-app route, `url` = other site.
const SERVICES = [
  { label: "Company registration", href: "/company-registration" },
  { label: "Private limited company", href: "/private-limited-company-registration" },
  { label: "GST registration", href: "/gst-registration" },
  { label: "Trademark and brand protection", href: "/trademark-registration" },
  { label: "All services", to: "/services" },
];

const COMPANY = [
  { label: "Bizpole One", to: "/bizpoleone" },
  { label: "Partners", to: "/partners" },
  { label: "Affiliate programme", to: "/affiliate" },
  { label: "Contact us", to: "/contact" },
];

const FREE_TOOLS = [
  { label: "Trademark search", to: "/trademark-search" },
  { label: "Trademark classes", href: "/trademark-classes" },
  { label: "Which business type suits me?", to: "/quiz" },
];

const LEGAL = [
  { to: "/privacy-policy", label: "Privacy Policy" },
  { to: "/terms-and-conditions", label: "Terms and Conditions" },
  { to: "/cancellation-refund-policy", label: "Cancellation and Refund Policy" },
];

const OFFICES = ["Palakkad (HQ)", "Bangalore", "Hyderabad", "Coimbatore", "Noida", "Pune", "Dubai", "+ other offices"];

const linkCls = "text-[13px] text-[#1a1a1a]/65 hover:text-[#1a1a1a] transition";

const FooterLink = ({ item }) => {
  const badge = item.soon && (
    <span className="ml-2 rounded bg-[#FCEFC7] px-1.5 py-0.5 text-[10px] font-semibold text-[#1a1a1a]">Soon</span>
  );
  if (item.to) return <Link to={item.to} className={linkCls}>{item.label}{badge}</Link>;
  if (item.href) return <a href={item.href} className={linkCls}>{item.label}{badge}</a>;
  if (item.url) return <a href={item.url} target="_blank" rel="noopener noreferrer" className={linkCls}>{item.label}{badge}</a>;
  return <span className="text-[13px] text-[#1a1a1a]/45">{item.label}{badge}</span>;
};

const Column = ({ title, items }) => (
  <div>
    <h3 className="mb-4 text-[15px] font-semibold text-[#1a1a1a]">{title}</h3>
    <ul className="space-y-3">
      {items.map((item) => <li key={item.label}><FooterLink item={item} /></li>)}
    </ul>
  </div>
);

export default function Footer() {
  const { items } = useProducts();
  const compass = productLink(items, /compass/i);
  const learning = productLink(items, /learning|academy/i);

  const PRODUCTS = [
    { label: "Bizpole One", to: "/bizpoleone" },
    { label: "JournL", url: productLink(items, /journl/i) || JOURNL_URL },
    { label: "Compass", url: compass, soon: !compass },
    { label: "CallMap CRM", soon: true },
    { label: "Bizpole Learning", url: learning, soon: !learning },
  ];

  return (
    <footer className="bg-white text-[#1a1a1a]">
      <div className="mx-auto max-w-[1200px] px-5 pt-14 sm:px-8 lg:px-12">
        <div className="grid grid-cols-2 gap-10 md:grid-cols-[1.5fr_1fr_1fr_1fr_1fr]">
          <div className="col-span-2 md:col-span-1">
            <Link to="/" aria-label="Bizpole home"><img src="/Images/logo.webp" alt="Bizpole" className="h-12 w-auto" /></Link>
            <p className="mt-4 max-w-[260px] text-[13px] font-semibold leading-relaxed">
              You start, run and grow the business. We build everything it stands on.
            </p>
            <p className="mt-4 text-[13px]"><span className="font-semibold">Phone:</span>{" "}
              <a href={CONTACT.phoneHref} className="text-[#1a1a1a]/70 hover:text-[#1a1a1a]">{CONTACT.phoneDisplay}</a>
            </p>
            <p className="mt-1 text-[13px]"><span className="font-semibold">Email:</span>{" "}
              <a href={`mailto:${CONTACT.email}`} className="text-[#1a1a1a]/70 hover:text-[#1a1a1a]">{CONTACT.email}</a>
            </p>
            <div className="mt-4 flex gap-4">
              {SOCIAL_LINKS.map(({ href, label, icon: Icon }) => (
                <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className="text-[15px] text-[#1a1a1a]/80 hover:text-[#1a1a1a]">
                  <Icon />
                </a>
              ))}
            </div>
          </div>
          <Column title="Services" items={SERVICES} />
          <Column title="Company" items={COMPANY} />
          <Column title="Products" items={PRODUCTS} />
          <Column title="Free Tools" items={FREE_TOOLS} />
        </div>

        <div className="mt-12 border-t border-black/10 pt-6">
          <h3 className="text-[15px] font-semibold">Our Offices</h3>
          <ul className="mt-4 flex flex-wrap gap-x-8 gap-y-3">
            {OFFICES.map((o) => (
              <li key={o} className="flex items-center gap-1.5 text-[13px] text-[#1a1a1a]/70">
                <MapPin className="h-3.5 w-3.5 text-[#EC5F4C]" /> {o}
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-8 flex flex-col gap-4 border-t border-black/10 py-6 md:flex-row md:items-end md:justify-between">
          <div className="text-[12px] text-[#1a1a1a]/65">
            <p>Made with <span className="text-[#EC5F4C]">❤</span> for Indian businesses, from Palakkad, a small town in Kerala.</p>
            <p className="mt-1">© {new Date().getFullYear()} Bizpole Business Acumen Private Limited. All rights reserved.</p>
          </div>
          <ul className="flex flex-wrap gap-x-2 gap-y-1 text-[12px] text-[#1a1a1a]/65">
            {LEGAL.map(({ to, label }, i) => (
              <li key={to} className="flex items-center gap-2">
                {i > 0 && <span aria-hidden="true">·</span>}
                <Link to={to} className="hover:text-[#1a1a1a]">{label}</Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
