import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { MotionConfig } from "framer-motion";

import { ScrollProgress } from "../components/Reveal";
import LandingHero from "../components/landing/LandingHero";
import WhyBizpole from "../components/landing/WhyBizpole";
import HowItWorks from "../components/landing/HowItWorks";
import ClientStories from "../components/landing/ClientStories";
import AppShowcase from "../components/landing/AppShowcase";
import BusinessJourney from "../components/landing/BusinessJourney";
import BizpoleSuite from "../components/landing/BizpoleSuite";
import FinalCta from "../components/landing/FinalCta";

export default function Home() {
  const { hash } = useLocation();

  // Navbar "Companies" → /#bizpole-suite from another page.
  useEffect(() => {
    if (!hash) return;
    const t = setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "smooth" }), 150);
    return () => clearTimeout(t);
  }, [hash]);

  return (
    <MotionConfig reducedMotion="user">
      <ScrollProgress />
      <LandingHero />
      <WhyBizpole />
      <HowItWorks />
      <ClientStories />
      <AppShowcase />
      <BusinessJourney />
      <BizpoleSuite />
      <FinalCta />
    </MotionConfig>
  );
}
