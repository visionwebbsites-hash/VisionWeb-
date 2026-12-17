import { Link } from "react-router-dom";
import { ArrowRight, Eye, Feather, Hand, MapPin, Scissors, Sparkles, Waves } from "lucide-react";
import { WA_LINK, scrollToSection, trackWhatsAppConversion } from "../data/site";
import { WhatsAppIcon } from "./WhatsAppIcon";

const QUICK_SERVICES = [
  { path: "/cabelos", label: "Cabelos", icon: Scissors },
  { path: "/manicure", label: "Unhas", icon: Hand },
  { path: "/cilios", label: "Cílios", icon: Eye },
  { path: "/sobrancelhas", label: "Sobrancelhas", icon: Feather },
  { path: "/maquiagem", label: "Maquiagem", icon: Sparkles },
  { path: "/estetica", label: "Estética", icon: Waves },
];

export const Hero = () => (
  <>
    <section id="inicio" data-testid="hero-section" className="sm-brand-hero">
      <div className="sm-brand-hero__photo">
        <img src="/images/senhorita-m-hero.webp"
          alt="Cabelos loiros iluminados — trabalho da Senhorita M"
          loading="eager" fetchPriority="high" decoding="async"
          width="1078" height="1320" data-testid="hero-main-image" />
      </div>
      <div className="sm-brand-hero__content">
        <p className="sm-brand-hero__location" data-testid="hero-badge-location">
          <MapPin size={15} strokeWidth={1.7} aria-hidden="true" />
          Santa Mônica · Florianópolis
        </p>
        <h1 data-testid="hero-headline">
          Beleza, cuidado<br className="sm-brand-desktop-break" /> e bem-estar
          <em>em um só lugar.</em>
        </h1>
        <p className="sm-brand-hero__description" data-testid="hero-subtitle">
          Cabelos, unhas, cílios, sobrancelhas, maquiagem e estética com qualidade e atendimento personalizado.
        </p>
        <div className="sm-brand-hero__actions">
          <a data-testid="hero-primary-cta-whatsapp" className="sm-brand-button sm-brand-button--cream"
            href={WA_LINK} onClick={() => trackWhatsAppConversion("home", "hero")}
            target="_blank" rel="noopener noreferrer">
            <WhatsAppIcon size={18} /> Agendar pelo WhatsApp
          </a>
          <a data-testid="hero-secondary-cta-servicos" href="#servicos"
            onClick={(e) => { e.preventDefault(); scrollToSection("servicos"); }}
            className="sm-brand-button sm-brand-button--outline">
            Conhecer serviços <ArrowRight size={16} aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
    <nav className="sm-brand-quick" aria-label="Serviços do salão">
      <div className="sm-brand-quick__grid">
        {QUICK_SERVICES.map(({ path, label, icon: Icon }) => (
          <Link key={path} to={path} className="sm-brand-quick__link">
            <Icon size={22} strokeWidth={1.6} aria-hidden="true" />
            <span>{label}</span>
            <ArrowRight size={17} strokeWidth={1.6} aria-hidden="true" />
          </Link>
        ))}
      </div>
    </nav>
  </>
);
