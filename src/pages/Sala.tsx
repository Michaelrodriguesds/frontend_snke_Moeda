import { useState, useEffect } from "react";
import { useParams, useNavigate, Navigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Users, Coins, Percent, Apple, KeyRound, Trophy } from "lucide-react";
import { apiGet, apiPost, ApiError } from "@/lib/api";
import type { SalaPublica } from "@/types";
import { useJogadorAtual } from "@/hooks/useJogador";
import { PartidaAoVivo } from "@/components/game/PartidaAoVivo";
import { Botao } from "@/components/ui/Botao";
import { Cartao, Selo } from "@/components/ui/basicos";

const REACOES = ["🔥", "😱", "💀", "👏", "🐍"];

export default function Sala() {
  const { pin } = useParams<{ pin: string }>();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data: jogador } = useJogadorAtual();
  const [iniciando, setIniciando] = useState(false);
  const [saindo, setSaindo] = useState(false);
  const [emPartida, setEmPartida] = useState(false);

  const { data: sala, isLoading } = useQuery({
    queryKey: ["sala", pin],
    queryFn: () => apiGet<SalaPublica>(`/api/salas/${pin}`),
    refetchInterval: 2000, // mantém o polling mesmo depois de finalizada, pra reações continuarem chegando
    enabled: !!pin,
  });

  // Quando a sala entra em andamento, abre a partida em tempo real (WebSocket).
  // Fica aberta até o jogador tocar em "Continuar", mesmo depois da sala finalizar,
  // para ele ver o resultado completo.
  useEffect(() => {
    if (sala?.status === "em_andamento" && sala.jogadores.some((j) => j.jogador_id === jogador?.id)) {
      setEmPartida(true);
    }
  }, [sala?.status, sala?.jogadores, jogador?.id]);

  if (!jogador) return <Navigate to="/" replace />;
  if (isLoading || !sala) return <div className="p-8 text-center text-slate-500">Carregando sala…</div>;

  const euNaSala = sala.jogadores.find((j) => j.jogador_id === jogador.id);
  const jaSouVencedor = sala.vencedor_id === jogador.id;

  async function iniciar() {
    setIniciando(true);
    try {
      const atualizada = await apiPost<SalaPublica>(`/api/salas/${pin}/iniciar`);
      qc.setQueryData(["sala", pin], atualizada);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Não foi possível iniciar.");
    } finally {
      setIniciando(false);
    }
  }

  async function sairDaSala() {
    setSaindo(true);
    try {
      await apiPost(`/api/salas/${pin}/sair`);
      toast.success("Você saiu da sala — sua entrada foi devolvida.");
      navigate("/multiplayer");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Não foi possível sair da sala.");
    } finally {
      setSaindo(false);
    }
  }

  function fecharPartida() {
    setEmPartida(false);
    qc.invalidateQueries({ queryKey: ["jogador-atual"] });
    qc.invalidateQueries({ queryKey: ["sala", pin] });
  }

  async function enviarReacao(emoji: string) {
    try {
      const atualizada = await apiPost<SalaPublica>(`/api/salas/${pin}/reagir`, { emoji });
      qc.setQueryData(["sala", pin], atualizada);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Não foi possível enviar a reação.");
    }
  }

  // Durante a partida só o jogo aparece: tabuleiro e controles ficam inteiros na tela.
  if (emPartida && euNaSala && pin) {
    return (
      <div className="mx-auto flex max-w-2xl flex-col gap-2 px-3 py-2">
        <PartidaAoVivo pin={pin} onFechar={fecharPartida} />
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4 px-4 py-6">
      <Cartao className="grid grid-cols-2 gap-3 sm:grid-cols-4" data-testid="hud-sala">
        <div className="flex flex-col items-center gap-1">
          <KeyRound className="h-4 w-4 text-cyan-400" />
          <span className="font-mono text-lg font-bold" data-testid="sala-pin">
            {sala.pin}
          </span>
          <span className="text-[10px] uppercase text-slate-500">PIN</span>
        </div>
        <div className="flex flex-col items-center gap-1">
          <Users className="h-4 w-4 text-emerald-400" />
          <span className="font-mono text-lg font-bold" data-testid="sala-jogadores-count">
            {sala.jogadores.length}
          </span>
          <span className="text-[10px] uppercase text-slate-500">Conectados</span>
        </div>
        <div className="flex flex-col items-center gap-1">
          <Coins className="h-4 w-4 text-dourado-400" />
          <span className="font-mono text-lg font-bold text-dourado-300" data-testid="sala-pote">
            {sala.pote.toFixed(2)}
          </span>
          <span className="text-[10px] uppercase text-slate-500">Pote (FV)</span>
        </div>
        <div className="flex flex-col items-center gap-1">
          <Percent className="h-4 w-4 text-slate-400" />
          <span className="font-mono text-lg font-bold" data-testid="sala-taxa">
            {sala.taxa_casa_percentual}%
          </span>
          <span className="text-[10px] uppercase text-slate-500">Taxa casa</span>
        </div>
      </Cartao>

      <Cartao className="flex items-center justify-between" data-testid="sala-status-bar">
        <div>
          <p className="text-xs uppercase tracking-wide text-slate-500">Status da sala</p>
          <Selo cor={sala.status === "em_andamento" ? "perigo" : sala.status === "finalizada" ? "dourado" : "esmeralda"}>
            {sala.status === "aguardando" && "Aguardando jogadores"}
            {sala.status === "em_andamento" && "● Partida em andamento"}
            {sala.status === "finalizada" && "Rodada finalizada"}
          </Selo>
        </div>
        <div className="text-right">
          <p className="flex items-center justify-end gap-1 text-xs uppercase tracking-wide text-slate-500">
            <Apple className="h-3 w-3" /> Projeção de prêmio
          </p>
          <p className="font-mono text-xl font-black text-dourado-400" data-testid="sala-projecao-premio">
            {sala.projecao_premio.toFixed(2)} FV
          </p>
        </div>
      </Cartao>

      <Cartao>
        <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">Jogadores na sala</p>
        <div className="flex flex-col gap-2" data-testid="lista-jogadores-sala">
          {sala.jogadores.map((j) => (
            <div key={j.jogador_id} className="flex items-center justify-between rounded-lg bg-black/30 px-3 py-2">
              <span className={j.jogador_id === jogador.id ? "font-bold text-emerald-300" : "text-slate-300"}>
                {j.nome}
                {sala.vencedor_id === j.jogador_id && <Trophy className="ml-1 inline h-3.5 w-3.5 text-dourado-400" />}
              </span>
              {j.sobreviveu !== null && (
                <span className="text-xs text-slate-500">
                  {j.comidas_comidas} comidas · {j.sobreviveu ? "sobreviveu" : "eliminado"}
                </span>
              )}
            </div>
          ))}
        </div>
      </Cartao>

      {sala.status === "aguardando" && euNaSala && (
        <div className="flex gap-2">
          <Botao onClick={iniciar} disabled={iniciando} className="flex-1" data-testid="btn-iniciar-sala">
            Iniciar partida ({sala.jogadores.length}/{2} mínimo)
          </Botao>
          <Botao onClick={sairDaSala} disabled={saindo} variante="fantasma" data-testid="btn-sair-sala">
            Sair (devolve a ficha)
          </Botao>
        </div>
      )}

      {sala.status === "finalizada" && (
        <Cartao className="text-center" data-testid="resultado-final-sala">
          {sala.cancelada ? (
            <>
              <p className="text-lg font-black text-cyan-300">Partida cancelada</p>
              <p className="mt-1 text-sm text-slate-400">
                Nem todo mundo conectou a tempo — sua ficha já foi devolvida automaticamente.
              </p>
            </>
          ) : jaSouVencedor ? (
            <>
              <Trophy className="mx-auto h-8 w-8 text-dourado-400" />
              <p className="mt-2 text-lg font-black text-dourado-300">
                Você venceu! +{(euNaSala?.premio_recebido ?? sala.projecao_premio).toFixed(2)} fichas virtuais
              </p>
            </>
          ) : (
            <p className="text-slate-400">Rodada encerrada. Vencedor: {sala.jogadores.find((j) => j.jogador_id === sala.vencedor_id)?.nome}</p>
          )}
          <Botao className="mt-4" onClick={() => navigate("/multiplayer")} data-testid="btn-nova-sala">
            Jogar outra rodada
          </Botao>
        </Cartao>
      )}

      <Cartao data-testid="reacoes-rapidas">
        <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">Reações da sala</p>
        <div className="mb-3 flex flex-wrap gap-1.5 min-h-[1.75rem]" data-testid="lista-reacoes">
          {sala.reacoes.length === 0 && (
            <span className="text-xs text-slate-600">Nenhuma reação ainda — seja o primeiro.</span>
          )}
          {sala.reacoes.map((r) => (
            <span
              key={r.id}
              className="flex items-center gap-1 rounded-full border border-slate-600/40 bg-black/30 px-2 py-1 text-sm"
              title={r.jogador_nome}
            >
              {r.emoji} <span className="text-[10px] text-slate-500">{r.jogador_nome}</span>
            </span>
          ))}
        </div>
        <div className="flex items-center justify-center gap-2">
          {REACOES.map((r) => (
            <button
              key={r}
              onClick={() => enviarReacao(r)}
              data-testid={`reacao-${r}`}
              className="rounded-full border border-slate-600/40 bg-black/30 px-3 py-1.5 text-lg transition active:scale-90 hover:border-emerald-400/40"
            >
              {r}
            </button>
          ))}
        </div>
      </Cartao>

      <p className="text-center text-[11px] text-slate-600">
        Mesma faixa para todos os jogadores da sala · Prêmio pago apenas ao 1º colocado
      </p>
    </div>
  );
}
