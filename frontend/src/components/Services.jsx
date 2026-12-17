import { Link } from "react-router-dom";
import { ArrowRight, Eye, Feather, Hand, Scissors, Sparkles, Waves } from "lucide-react";
import { SERVICES } from "../data/site";
import { Reveal, SectionHeading } from "./Reveal";

const ICONS = {
  "nail-designer": Hand,
  cabeleireira: Scissors,
  cilios: Eye,
  sobrancelhas: Feather,
  maquiagem: Sparkles,
  "estetica-corporal": Waves,
};

const PAGE_LINKS = {
  sobrancelhas: { path: "/sobrancelhas", label: "Ver galeria de sobrancelhas" },
  maquiagem: { path: "/maquiagem", label: "Ver galeria de maquiagem" },
  cilios: { path: "/cilios", label: "Ver galeria de cílios" },

  "nail-designer": { path: "/manicure", label: "Ver galeria de manicure" },
  cabeleireira: { path: "/cabelos", label: "Ver galeria de cabelos" },
  "estetica-corporal": { path: "/estetica", label: "Ver estética corporal" },
};

export const Services = () => (
  <section
    id="servicos"
    data-testid="servicos-section"
    className="bg-[#F8E9E4] py-20 sm:py-28"
  >
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <SectionHeading
        chapter="02"
        eyebrow="Nossos Serviços"
        title="TUDO PARA REALÇAR A SUA BELEZA"
        sub="Cuidados pensados para valorizar você em cada detalhe."
        testId="servicos-heading"
      />

      <div className="mt-14 grid gap-6 md:grid-cols-2 lg:gap-8">
        {SERVICES.map((cat, i) => {
          const Icon = ICONS[cat.id];
          return (
            <Reveal key={cat.id} delay={i * 0.08} className={cat.featured ? "md:col-span-2" : ""}>
              <article
                data-testid={`servicos-category-${cat.id}`}
                className="group flex h-full flex-col rounded-3xl border border-[#E9C8C2] bg-white p-7 shadow-[0_1px_2px_rgba(61,16,32,0.04)] transition-[transform,border-color,box-shadow] duration-300 hover:-translate-y-1 hover:border-[#78162F]/50 hover:shadow-[0_20px_40px_-20px_rgba(61,16,32,0.16)] sm:p-9"
              >
                <div className="flex items-start justify-between">
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#FCECE7] text-[#78162F]">
                    <Icon size={20} strokeWidth={1.6} />
                  </span>
                  
                </div>
                <h3 className="mt-6 font-serif text-2xl font-medium text-[#3D1020] sm:text-3xl">
                  {cat.title}
                </h3>
                <p className="mt-1.5 text-sm italic text-[#78162F]">
                  {cat.tagline}
                </p>
                <ul className={`mt-6 grid flex-1 grid-cols-1 gap-x-6 gap-y-2.5 sm:grid-cols-2 ${cat.featured ? "lg:grid-cols-3" : ""}`}>
                  {cat.items.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-sm text-[#532A35]"
                    >
                      <span className="mt-0.5 text-[10px] text-[#A46C43]">✦</span>
                      {item}
                    </li>
                  ))}
                </ul>
                {PAGE_LINKS[cat.id] && (
                  <Link
                    data-testid={`servicos-link-${cat.id}`}
                    to={PAGE_LINKS[cat.id].path}
                    className="mt-8 inline-flex items-center justify-center gap-2 rounded-full border border-[#78162F]/45 px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#620D24] transition-colors duration-300 hover:border-[#78162F] hover:bg-[#FCECE7]"
                  >
                    {PAGE_LINKS[cat.id].label}
                    <ArrowRight size={14} />
                  </Link>
                )}
              </article>
            </Reveal>
          );
        })}
      </div>

    </div>
  </section>
);
