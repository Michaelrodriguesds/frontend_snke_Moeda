import { Routes, Route, Link } from "react-router-dom";
import { Lock } from "lucide-react";
import { BarraSuperior } from "@/components/layout/BarraSuperior";
import { AvisoGlobal } from "@/components/layout/AvisoGlobal";
import Home from "@/pages/Home";
import Solo from "@/pages/Solo";
import Multiplayer from "@/pages/Multiplayer";
import Sala from "@/pages/Sala";
import Ranking from "@/pages/Ranking";
import Admin from "@/pages/Admin";
import Perfil from "@/pages/Perfil";

export default function App() {
  return (
    <div className="min-h-screen pb-6">
      <BarraSuperior />
      <AvisoGlobal />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/solo" element={<Solo />} />
        <Route path="/multiplayer" element={<Multiplayer />} />
        <Route path="/sala/:pin" element={<Sala />} />
        <Route path="/ranking" element={<Ranking />} />
        <Route path="/perfil" element={<Perfil />} />
        <Route path="/admin" element={<Admin />} />
      </Routes>

      {/* Acesso admin discreto — só um cadeado no rodapé, fora do menu principal */}
      <Link
        to="/admin"
        data-testid="link-admin-discreto"
        title="Acesso administrativo"
        className="fixed bottom-3 right-3 z-30 flex h-8 w-8 items-center justify-center rounded-full text-slate-700 opacity-40 transition hover:opacity-100 hover:text-emerald-400"
      >
        <Lock className="h-4 w-4" />
      </Link>
    </div>
  );
}
