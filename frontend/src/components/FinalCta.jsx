import { trackWhatsAppConversion, waLinkForCategory } from "../data/site";
import { Reveal } from "./Reveal";
import { WhatsAppIcon } from "./WhatsAppIcon";

export const FinalCta = ({ serviceCategory = "home" }) => (
  <section
    data-testid="cta-final-section"
    className="grain relative overflow-hidden bg-[#3D1020] py-24 sm:py-32"
  >
    <div
      className="pointer-events-none absolute inset-0"
      style={{
        background:
          "radial-gradient(circle at 50% 120%, rgba(192,108,92,0.4) 0%, rgba(61,16,32,0) 60%)",
      }}
    />
    <div className="relative mx-auto flex max-w-4xl flex-col items-center px-4 text-center sm:px-6">
      <Reveal>
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#F0C79E]">
          Senhorita M · Espaço de Beleza
        </p>
      </Reveal>
      <Reveal delay={0.1}>
        <h2
          data-testid="cta-final-headline"
          className="mt-6 text-balance font-serif text-4xl font-medium leading-[1.08] tracking-tight text-[#FFF7F2] sm:text-5xl lg:text-6xl"
        >
          PRONTA PARA <em className="italic text-[#A46C43]">CUIDAR DE VOCÊ?</em>
        </h2>
      </Reveal>
      <Reveal delay={0.2}>
        <p className="mt-6 max-w-xl text-base leading-relaxed text-[#F1DBD4] sm:text-lg">
          Agende seu horário e venha viver sua experiência de beleza na
          Senhorita M.
        </p>
      </Reveal>
      <Reveal delay={0.3}>
        <a
          data-testid="cta-final-button-whatsapp"
          href={waLinkForCategory(serviceCategory)}
          onClick={() => trackWhatsAppConversion(serviceCategory, "final_cta")}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-10 inline-flex items-center gap-3 rounded-full bg-[#FFF7F2] px-10 py-5 text-sm font-semibold uppercase tracking-[0.12em] text-[#620D24] shadow-[0_20px_45px_-15px_rgba(0,0,0,0.5)] transition-[transform,background-color,box-shadow] duration-300 hover:-translate-y-1 hover:bg-white sm:px-12"
        >
          <WhatsAppIcon size={19} className="text-[#78162F]" />
          Agendar pelo WhatsApp
        </a>
      </Reveal>
    </div>
  </section>
);
