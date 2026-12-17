import { Link } from "react-router-dom";
import { Instagram, Phone } from "lucide-react";
import { ADDRESS, IG_HANDLE, IG_LINK, NAV_LINKS, WA_DISPLAY, scrollToSection } from "../data/site";
import { WhatsAppIcon } from "./WhatsAppIcon";

export const Footer = () => {
  return (
  <footer
    data-testid="footer-section"
    className="border-t border-white/10 bg-[#3D1020] pb-10 pt-16 text-[#F1DBD4]"
  >
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="grid gap-12 md:grid-cols-3">
        <div>
          <div className="flex items-center gap-3.5">
            <img
              src="/images/senhorita-m-brand.webp"
              alt="Logo Senhorita M"
              data-testid="footer-logo"
              className="h-12 w-12 rounded-full object-cover"
              loading="lazy"
              decoding="async"
            />
            <div className="leading-tight">
              <p className="font-serif text-xl font-semibold italic text-[#FFF7F2]">
                Senhorita M
              </p>
              <p className="text-[9px] font-semibold uppercase tracking-[0.3em] text-[#A46C43]">
                Espaço de Beleza
              </p>
            </div>
          </div>
          <p className="mt-6 max-w-xs text-sm leading-relaxed text-[#DEC3BA]">
            {ADDRESS.street} — {ADDRESS.district}, {ADDRESS.city}
          </p>
        </div>

        <nav aria-label="Links do rodapé">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#F0C79E]">
            Navegação
          </p>
          <ul className="mt-5 space-y-3">
            {NAV_LINKS.map((l) => (
              <li key={l.id}>
                <a
                  data-testid={`footer-${l.testId.replace("nav-", "")}`}
                  href={`/#${l.id}`}
                  onClick={(e) => {
                    if (window.location.pathname === "/") {
                      e.preventDefault();
                      scrollToSection(l.id);
                    }
                  }}
                  className="text-sm text-[#F1DBD4] transition-colors hover:text-[#FFF7F2]"
                >
                  {l.label}
                </a>
              </li>
            ))}
            <li>
              <Link data-testid="footer-link-cabelos" to="/cabelos" className="text-sm text-[#F1DBD4] transition-colors hover:text-[#FFF7F2]">
                Cabelos
              </Link>
            </li>
            <li>
              <Link data-testid="footer-link-manicure" to="/manicure" className="text-sm text-[#F1DBD4] transition-colors hover:text-[#FFF7F2]">
                Manicure
              </Link>
            </li>
            <li>
              <Link data-testid="footer-link-estetica" to="/estetica" className="text-sm text-[#F1DBD4] transition-colors hover:text-[#FFF7F2]">
                Estética Corporal
              </Link>
            </li>
            <li>
              <Link data-testid="footer-link-sobrancelhas" to="/sobrancelhas" className="text-sm text-[#F1DBD4] transition-colors hover:text-[#FFF7F2]">Sobrancelhas</Link>
            </li>
            <li>
              <Link data-testid="footer-link-maquiagem" to="/maquiagem" className="text-sm text-[#F1DBD4] transition-colors hover:text-[#FFF7F2]">Maquiagem</Link>
            </li>
            <li>
              <Link data-testid="footer-link-cilios" to="/cilios" className="text-sm text-[#F1DBD4] transition-colors hover:text-[#FFF7F2]">Cílios</Link>
            </li>
          </ul>
        </nav>

        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#F0C79E]">
            Contato
          </p>
          <div className="mt-5 space-y-3.5">
            <p
              data-testid="footer-whatsapp-link"
              className="flex items-center gap-3 text-sm"
            >
              <WhatsAppIcon size={15} className="text-[#A46C43]" />
              {WA_DISPLAY}
            </p>
            <a
              data-testid="footer-instagram-link"
              href={IG_LINK}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 text-sm transition-colors hover:text-[#FFF7F2]"
            >
              <Instagram size={15} className="text-[#A46C43]" strokeWidth={1.8} />
              {IG_HANDLE}
            </a>
            <a
              data-testid="footer-phone-link"
              href="tel:+5548992118889"
              className="flex items-center gap-3 text-sm transition-colors hover:text-[#FFF7F2]"
            >
              <Phone size={15} className="text-[#A46C43]" strokeWidth={1.8} />
              {WA_DISPLAY}
            </a>
          </div>
        </div>
      </div>

      <div className="mt-14 border-t border-white/10 pt-7 text-center">
        <p
          data-testid="footer-copyright-text"
          className="text-xs text-[#DEC3BA]"
        >
          © 2026 Senhorita M Espaço de Beleza. Todos os direitos reservados.
        </p>
      </div>
    </div>
  </footer>
  );
};
