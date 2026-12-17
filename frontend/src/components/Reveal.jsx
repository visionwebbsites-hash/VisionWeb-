import { motion } from "framer-motion";

const EASE = [0.22, 1, 0.36, 1];

export const Reveal = ({
  children,
  delay = 0,
  y = 32,
  className = "",
  ...rest
}) => (
  <motion.div
    className={className}
    initial={{ opacity: 0, y }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, margin: "-70px" }}
    transition={{ duration: 0.9, delay, ease: EASE }}
    {...rest}
  >
    {children}
  </motion.div>
);

export const SectionHeading = ({
  eyebrow,
  title,
  sub,
  align = "center",
  dark = false,
  testId,
}) => {
  const alignCls =
    align === "left" ? "items-start text-left" : "items-center text-center";
  return (
    <div className={`flex flex-col gap-5 ${alignCls}`} data-testid={testId}>
      <Reveal>
        <p
          className={`flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.3em] ${
            dark ? "text-[#F0C79E]" : "text-[#78162F]"
          }`}
        >
          
          <span
            className={`h-px w-8 ${dark ? "bg-[#F0C79E]/50" : "bg-[#78162F]/40"}`}
          />
          {eyebrow}
        </p>
      </Reveal>
      <Reveal delay={0.1}>
        <h2
          className={`max-w-3xl text-balance font-serif text-3xl font-medium leading-[1.12] tracking-tight sm:text-4xl lg:text-5xl ${
            dark ? "text-[#FFF7F2]" : "text-[#3D1020]"
          }`}
        >
          {title}
        </h2>
      </Reveal>
      {sub && (
        <Reveal delay={0.18}>
          <p
            className={`max-w-xl text-base leading-relaxed sm:text-lg ${
              dark ? "text-[#F1DBD4]" : "text-[#754F55]"
            }`}
          >
            {sub}
          </p>
        </Reveal>
      )}
    </div>
  );
};

export const CtaButton = ({
  children,
  href,
  onClick,
  variant = "primary",
  className = "",
  testId,
  icon,
}) => {
  const base =
    "inline-flex items-center justify-center gap-2.5 rounded-full px-7 py-3.5 text-sm font-semibold uppercase tracking-[0.1em] transition-[transform,box-shadow,background-color,color,border-color] duration-300 hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#78162F]";
  const styles = {
    primary:
      "bg-[#78162F] text-white shadow-[0_10px_25px_-8px_rgba(120,22,47,0.55)] hover:bg-[#580D22] hover:shadow-[0_16px_32px_-10px_rgba(152,74,59,0.6)]",
    outline:
      "border border-[#78162F]/45 bg-transparent text-[#620D24] hover:border-[#78162F] hover:bg-[#FCECE7]",
    ghostDark:
      "border border-[#FFF7F2]/35 bg-transparent text-[#FFF7F2] hover:bg-[#FFF7F2]/10",
    light:
      "bg-[#FFF7F2] text-[#620D24] shadow-[0_14px_30px_-12px_rgba(0,0,0,0.45)] hover:bg-white",
  };
  return (
    <a
      data-testid={testId}
      href={href}
      onClick={onClick}
      target={href?.startsWith("http") ? "_blank" : undefined}
      rel={href?.startsWith("http") ? "noopener noreferrer" : undefined}
      className={`${base} ${styles[variant]} ${className}`}
    >
      {icon}
      {children}
    </a>
  );
};
