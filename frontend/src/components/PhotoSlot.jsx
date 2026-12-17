import { Flower2 } from "lucide-react";

export const PhotoSlot = ({
  label,
  tag = "Em breve",
  ratio = "aspect-[4/5]",
  src,
  alt,
  className = "",
  testId,
  eager = false,
}) => (
  <figure
    data-testid={testId}
    className={`group relative overflow-hidden rounded-xl border border-[#E9C8C2] bg-gradient-to-br from-[#FCECE7] to-[#F0DCD5] shadow-[0_1px_2px_rgba(61,16,32,0.04)] ${ratio} ${className}`}
  >
    {src ? (
      <img
        src={src}
        alt={alt || label}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
      />
    ) : (
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-full border border-[#78162F]/30 bg-white/60 text-[#78162F]">
          <Flower2 size={20} strokeWidth={1.5} />
        </span>
        <figcaption className="font-serif text-lg italic leading-snug text-[#620D24]">
          {label}
        </figcaption>
        <span className="text-[10px] font-semibold uppercase tracking-[0.3em] text-[#78162F]/80">
          {tag}
        </span>
      </div>
    )}
  </figure>
);
