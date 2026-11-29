import { useQuery } from "@tanstack/react-query";
import { Trophy, Medal } from "lucide-react";
import { apiGet } from "@/lib/api";
import type { JogadorPublico } from "@/types";
import { Cartao } from "@/components/ui/basicos";

export default function Ranking() {
  const { data: jogadores, isLoading } = useQuery({
    queryKey: ["ranking"],
    queryFn: () => apiGet<JogadorPublico[]>("/api/jogadores/ranking"),
  });

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-4 px-4 py-6">
      <div className="text-center">
        <Trophy className="mx-auto h-8 w-8 text-dourado-400" />
        <h1 className="font-display text-xl font-black text-dourado-300">Ranking Global</h1>
        <p className="text-sm text-slate-400">Maiores saldos em fichas virtuais da arena</p>
      </div>

      {isLoading && <p className="text-center text-slate-500">Carregando…</p>}

      <div className="flex flex-col gap-2" data-testid="lista-ranking">
        {jogadores?.map((j, i) => (
          <Cartao key={j.id} className="flex items-center justify-between" data-testid={`ranking-item-${i}`}>
            <div className="flex items-center gap-3">
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-full font-black ${
                  i === 0
                    ? "bg-dourado-500/20 text-dourado-300"
                    : i === 1
                    ? "bg-slate-400/20 text-slate-300"
                    : i === 2
                    ? "bg-orange-700/20 text-orange-400"
                    : "bg-black/30 text-slate-500"
                }`}
              >
                {i < 3 ? <Medal className="h-4 w-4" /> : i + 1}
              </span>
              <span className="font-semibold">{j.nome}</span>
            </div>
            <span className="font-mono font-bold text-dourado-400">{j.saldo_fichas.toFixed(2)} FV</span>
          </Cartao>
        ))}
        {jogadores?.length === 0 && <p className="text-center text-slate-500">Nenhum jogador ainda.</p>}
      </div>
    </div>
  );
}
