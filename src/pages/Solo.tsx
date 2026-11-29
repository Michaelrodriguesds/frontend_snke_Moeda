import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { GameCanvas } from "@/components/game/GameCanvas";
import { useJogadorAtual } from "@/hooks/useJogador";
import type { ResultadoFinal } from "@/components/game/motor";

export default function Solo() {
  const { data: jogador, isLoading } = useJogadorAtual();
  const navigate = useNavigate();

  if (isLoading) return null;
  if (!jogador) {
    navigate("/");
    return null;
  }

  function aoFinalizar(resultado: ResultadoFinal) {
    if (resultado.vivoNoFim) {
      toast.success(`Você sobreviveu e comeu ${resultado.comidasComidas} comidas! 🏆`);
    } else {
      toast.message(`Eliminado — ${resultado.comidasComidas} comidas coletadas.`);
    }
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4 px-4 py-6">
      <div>
        <h1 className="font-display text-xl font-black text-emerald-300">Treino Solo</h1>
        <p className="text-sm text-slate-400">Você contra 3 bots. Modo de treino — sem fichas envolvidas.</p>
      </div>
      <GameCanvas
        nomeJogador={jogador.nome}
        idJogador={jogador.id}
        quantidadeBots={3}
        onFimDePartida={aoFinalizar}
      />
    </div>
  );
}
