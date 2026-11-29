import { Link, useLocation } from "react-router-dom";
import { Gamepad2, Swords, Trophy, Coins, Wallet } from "lucide-react";
import { useJogadorAtual } from "@/hooks/useJogador";
import { Selo } from "@/components/ui/basicos";

export function BarraSuperior() {
  const { data: jogador } = useJogadorAtual();
  const loc = useLocation();

  const links = [
    { to: "/solo", label: "Solo", icone: Gamepad2 },
    { to: "/multiplayer", label: "Multiplayer", icone: Swords },
    { to: "/ranking", label: "Ranking", icone: Trophy },
    { to: "/perfil", label: "Perfil", icone: Wallet },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-emerald-500/10 bg-obsidian-950/85 backdrop-blur-md">
      <div className="bg-dourado-500/10 border-b border-dourado-500/20 px-4 py-1 text-center text-[11px] font-bold uppercase tracking-widest text-dourado-400" data-testid="aviso-demonstracao">
        ⚠ Ambiente de demonstração — fichas virtuais, sem qualquer valor monetário real
      </div>
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        <Link to="/" className="font-display text-lg font-black tracking-wider text-emerald-300" data-testid="link-home">
          SNAKE<span className="text-cyan-400">BET</span>
        </Link>

        <nav className="hidden items-center gap-1 sm:flex">
          {links.map((l) => {
            const ativo = loc.pathname.startsWith(l.to);
            const Icone = l.icone;
            return (
              <Link
                key={l.to}
                to={l.to}
                data-testid={`nav-${l.label.toLowerCase()}`}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
                  ativo ? "bg-emerald-500/15 text-emerald-300" : "text-slate-400 hover:text-emerald-300"
                }`}
              >
                <Icone className="h-4 w-4" />
                {l.label}
              </Link>
            );
          })}
        </nav>

        {jogador && (
          <Selo cor="dourado" data-testid="saldo-fichas-topo">
            <Coins className="h-3 w-3" /> {jogador.saldo_fichas.toFixed(2)} FV
          </Selo>
        )}
      </div>

      <nav className="flex items-center justify-around border-t border-emerald-500/10 py-1.5 sm:hidden">
        {links.map((l) => {
          const ativo = loc.pathname.startsWith(l.to);
          const Icone = l.icone;
          return (
            <Link
              key={l.to}
              to={l.to}
              data-testid={`nav-mobile-${l.label.toLowerCase()}`}
              className={`flex flex-col items-center gap-0.5 px-2 text-[10px] font-semibold ${
                ativo ? "text-emerald-300" : "text-slate-500"
              }`}
            >
              <Icone className="h-5 w-5" />
              {l.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
