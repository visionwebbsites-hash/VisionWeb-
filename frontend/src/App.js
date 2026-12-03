import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";

const Home = lazy(() => import("./pages/HomePage"));
const CategoryPage = lazy(() => import("./pages/CategoryPage"));
const EsteticaPage = lazy(() => import("./pages/EsteticaPage"));
const AdminLogin = lazy(() => import("./pages/AdminLogin"));
const AdminPanel = lazy(() => import("./pages/AdminPanel"));
const NotFound = lazy(() => import("./pages/NotFound"));

export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<div role="status" aria-label="Carregando página" className="min-h-screen bg-[#FDFBF7]" />}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route
          path="/cabelos"
          element={
            <CategoryPage
              category="cabelos"
              serviceId="cabeleireira"
              path="/cabelos"
              title="Cabelos"
              seoTitle="Cabeleireiro em Santa Mônica, Florianópolis | Senhorita M"
              seoDesc="Mechas, coloração, escova, penteados e corte de cabelo na Senhorita M, salão de beleza em Santa Mônica, Florianópolis. Agende pelo WhatsApp."
              intro="Mechas, coloração, escova, penteados e corte — cuidado completo para os seus cabelos, com atendimento personalizado na Senhorita M."
            />
          }
        />
        <Route
          path="/manicure"
          element={
            <CategoryPage
              category="manicure"
              serviceId="nail-designer"
              path="/manicure"
              title="Manicure"
              seoTitle="Manicure em Santa Mônica, Florianópolis | Senhorita M"
              seoDesc="Alongamento de unhas, esmaltação em gel, manicure tradicional e spa dos pés na Senhorita M, Santa Mônica, Florianópolis. Agende pelo WhatsApp."
              intro="Alongamentos, esmaltação em gel, nail art e spa dos pés — unhas impecáveis em cada detalhe, na Senhorita M."
            />
          }
        />
        <Route path="/sobrancelhas" element={<CategoryPage key="sobrancelhas" category="sobrancelhas" serviceId="sobrancelhas" path="/sobrancelhas" title="Sobrancelhas" seoTitle="Sobrancelhas em Santa Mônica, Florianópolis | Senhorita M" seoDesc="Design de sobrancelhas e henna na Senhorita M, em Santa Mônica, Florianópolis. Conheça nossos trabalhos e agende pelo WhatsApp." intro="Design e henna para realçar a expressão do seu rosto, com cuidado personalizado na Senhorita M." />} />
        <Route path="/maquiagem" element={<CategoryPage key="maquiagem" category="maquiagem" serviceId="maquiagem" path="/maquiagem" title="Maquiagem" seoTitle="Maquiagem em Santa Mônica, Florianópolis | Senhorita M" seoDesc="Maquiagem social, para eventos e produção fotográfica na Senhorita M, Santa Mônica, Florianópolis. Conheça nossos trabalhos e agende." intro="Maquiagem social, para eventos e produção fotográfica — uma produção pensada para os seus momentos especiais." />} />
        <Route path="/cilios" element={<CategoryPage key="cilios" category="cilios" serviceId="cilios" path="/cilios" title="Cílios" seoTitle="Cílios em Santa Mônica, Florianópolis | Senhorita M" seoDesc="Extensão de cílios na Senhorita M, Santa Mônica, Florianópolis. Pop Lash, fio a fio, volume russo e brasileiro. Agende pelo WhatsApp." intro="Pop Lash, fio a fio, volume russo e volume brasileiro — cuidados para valorizar o seu olhar." />} />
        <Route path="/estetica" element={<EsteticaPage />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin" element={<AdminPanel />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
