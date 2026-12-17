import { Link } from "react-router-dom";
import { Seo } from "../components/Seo";
import { IMAGES } from "../data/site";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#FFF7F2] px-6 text-center">
      <Seo
        title="Página não encontrada | Senhorita M Espaço de Beleza"
        description="A página que você procura não existe. Volte para a página inicial da Senhorita M Espaço de Beleza em Florianópolis."
        path="/404"
      />
      <img
        src={IMAGES.logo}
        alt="Logo Senhorita M"
        className="h-16 w-16 rounded-full border border-[#E9C8C2] object-cover"
      />
      <h1 className="mt-8 font-serif text-5xl font-medium text-[#3D1020]">404</h1>
      <p className="mt-3 max-w-sm text-base text-[#754F55]">
        A página que você procura não existe ou foi movida.
      </p>
      <Link
        data-testid="notfound-home-link"
        to="/"
        className="mt-8 rounded-full bg-[#78162F] px-8 py-3.5 text-sm font-semibold uppercase tracking-[0.1em] text-white transition-colors duration-300 hover:bg-[#580D22]"
      >
        Voltar ao início
      </Link>
    </div>
  );
}
