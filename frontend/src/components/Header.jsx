import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, X } from "lucide-react";
import { NAV_LINKS, WA_LINK, scrollToSection, trackWhatsAppConversion } from "../data/site";
import { WhatsAppIcon } from "./WhatsAppIcon";

export const Header = () => {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const go = (e, id) => {
    e.preventDefault();
    setOpen(false);
    if (location.pathname === "/") {
      scrollToSection(id);
    } else {
      navigate(`/#${id}`);
    }
  };

  return (
    <>
    <header
      data-testid="nav-header"
      className="sm-brand-header fixed inset-x-0 top-0 z-50"
    >
      <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <a
          data-testid="nav-logo-link"
          href="#inicio"
          onClick={(e) => go(e, "inicio")}
          className="sm-brand-logo"
        >
          <img
            src="/images/senhorita-m-brand.webp"
            alt="Logo Senhorita M Espaço de Beleza"
            width="52" height="52"
          />
          <span>
            <span className="sm-brand-logo__name">SENHORITA <b>M</b></span>
            <span className="sm-brand-logo__subtitle">Salão de Beleza</span>
          </span>
        </a>

        <nav className="hidden items-center gap-8 lg:flex" aria-label="Navegação principal">
          {NAV_LINKS.map((l) => (
            <a
              key={l.id}
              data-testid={l.testId}
              href={`#${l.id}`}
              onClick={(e) => go(e, l.id)}
              className="text-sm font-medium text-[#532A35] transition-colors duration-300 hover:text-[#78162F]"
            >
              {l.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          {location.pathname === "/" && (
            <a href={WA_LINK} target="_blank" rel="noopener noreferrer"
              onClick={() => trackWhatsAppConversion("home", "header")}
              className="sm-brand-header__cta" data-testid="nav-cta-whatsapp">
              <WhatsAppIcon size={16} /> Agendar
            </a>
          )}
          <button
            data-testid="mobile-menu-trigger"
            onClick={() => setOpen(true)}
            aria-label="Abrir menu"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[#E9C8C2] text-[#3D1020] lg:hidden"
          >
            <Menu size={19} strokeWidth={1.8} />
          </button>
        </div>
      </div>
    </header>

      <AnimatePresence>
        {open && (
          <motion.div
            data-testid="mobile-menu-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-0 z-[60] flex flex-col overflow-y-auto bg-[#FFF7F2] lg:hidden"
          >
            <div className="flex h-[68px] shrink-0 items-center justify-between border-b border-[#E9C8C2]/70 px-4">
              <span className="font-serif text-xl font-semibold italic text-[#3D1020]">
                Senhorita M
              </span>
              <button
                data-testid="mobile-menu-close"
                onClick={() => setOpen(false)}
                aria-label="Fechar menu"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-[#E9C8C2] text-[#3D1020]"
              >
                <X size={19} strokeWidth={1.8} />
              </button>
            </div>
            <nav className="flex flex-1 flex-col justify-center gap-2 px-8" aria-label="Menu móvel">
              {NAV_LINKS.map((l, i) => (
                <motion.a
                  key={l.id}
                  data-testid={`mobile-${l.testId}`}
                  href={`#${l.id}`}
                  onClick={(e) => go(e, l.id)}
                  initial={{ opacity: 0, x: -24 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.08 + i * 0.06, duration: 0.5 }}
                  className="border-b border-[#E9C8C2]/60 py-4 font-serif text-3xl font-medium text-[#3D1020]"
                >
                  {l.label}
                </motion.a>
              ))}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
