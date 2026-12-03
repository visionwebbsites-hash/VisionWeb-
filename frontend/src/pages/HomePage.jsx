import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import Lenis from "lenis";
import { Header } from "../components/Header";
import { Hero } from "../components/Hero";
import { TrustBar } from "../components/TrustBar";
import { Marquee } from "../components/Marquee";
import { About } from "../components/About";
import { Services } from "../components/Services";
import { Results } from "../components/Results";
import { Space } from "../components/Space";
import { Differentials } from "../components/Differentials";
import { Testimonials } from "../components/Testimonials";
import { Location } from "../components/Location";
import { Footer } from "../components/Footer";
import { PromoBanner } from "../components/PromoBanner";
import { Seo } from "../components/Seo";

export default function HomePage() {
  const location = useLocation();

  useEffect(() => {
    const lenis = new Lenis({ duration: 1.15, smoothWheel: true });
    window.__lenis = lenis;
    let rafId;
    const loop = (time) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
      window.__lenis = null;
    };
  }, []);

  useEffect(() => {
    if (location.hash) {
      const id = location.hash.slice(1);
      const t = setTimeout(() => {
        const el = document.getElementById(id);
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 400);
      return () => clearTimeout(t);
    }
    window.scrollTo(0, 0);
  }, [location.hash]);

  return (
    <div className="bg-[#FDFBF7] text-[#2C1810]">
      <Seo
        title="Senhorita M Espaço de Beleza | Salão de Beleza em Florianópolis"
        description="Senhorita M Espaço de Beleza em Santa Mônica, Florianópolis. Cabelos, unhas, cílios e sobrancelhas com atendimento personalizado. Agende pelo WhatsApp."
        path="/"
      />
      <Header />
      <main>
        <PromoBanner />
        <Hero />
        <TrustBar />
        <Marquee />
        <About />
        <Services />
        <Results />
        <Space />
        <Differentials />
        <Testimonials />
        <Location />
      </main>
      <Footer />
    </div>
  );
}
