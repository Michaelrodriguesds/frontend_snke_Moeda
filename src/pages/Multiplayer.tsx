import { useState } from "react";
import { useNavigate, Navigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Users, Zap } from "lucide-react";
import { apiGet, apiPost, ApiError } from "@/lib/api";
import type { FaixaEspera, FaixasInfo, SalaPublica } from "@/types";
import { useJogadorAtual } from "@/hooks/useJogador";
import { Botao } from "@/components/ui/Botao";
import { Cartao, Entrada, Selo } from "@/components/ui/basicos";
import { ChatGlobal } from "@/components/layout/ChatGlobal";

export default function Multiplayer() {
  const navigate = useNavigate();
  const { data: jogador } = useJogadorAtual();
  const { data: faixas } = useQuery({
    queryKey: ["faixas"],
    queryFn: () => apiGet<FaixasInfo>("/api/salas/faixas"),
  });
  const { data: espera } = useQuery({
    queryKey: ["lobby-aguardando"],
    queryFn: () => apiGet<FaixaEspera[]>("/api/salas/lobby/aguardando"),
    refetchInterval: 3000,
  });
  const [faixaSelecionada, setFaixaSelecionada] = useState<number | null>(null);
  const [pinDigitado, setPinDigitado] = useState("");
  const [criando, setCriando] = useState(false);
  const [entrando, setEntrando] = useState(false);
  const [entrandoRapido, setEntrandoRapido] = useState<number | null>(null);

  function esperaDaFaixa(v: number) {
    return espera?.find((e) => e.faixa_entrada === v);
  }

  async function criarSala() {
    if (!faixaSelecionada) {
      toast.error("Escolha uma faixa de entrada.");
      return;
    }
    setCriando(true);
    try {
      const sala = await apiPost<SalaPublica>("/api/salas", { faixa_entrada: faixaSelecionada });
      navigate(`/sala/${sala.pin}`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Não foi possível criar a sala.");
    } finally {
      setCriando(false);
    }
  }

  async function entrarRapido(faixa: number) {
    setEntrandoRapido(faixa);
    try {
      const sala = await apiPost<SalaPublica>("/api/salas/entrar-rapido", { faixa_entrada: faixa });
      navigate(`/sala/${sala.pin}`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Não foi possível entrar rápido.");
    } finally {
      setEntrandoRapido(null);
    }
  }

  async function entrarPorPin(e: React.FormEvent) {
    e.preventDefault();
    if (pinDigitado.length !== 4) {
      toast.error("O PIN da sala tem 4 dígitos.");
      return;
    }
    setEntrando(true);
    try {
      await apiPost<SalaPublica>(`/api/salas/${pinDigitado}/entrar`);
      navigate(`/sala/${pinDigitado}`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Não foi possível entrar na sala.");
    } finally {
      setEntrando(false);
    }
  }

  if (!jogador) return <Navigate to="/" replace />;

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6 px-4 py-6">
      <div>
        <h1 className="font-display text-xl font-black text-cyan-300">Multiplayer Demonstrativo</h1>
        <p className="text-sm text-slate-400">
          Salas com PIN, pote calculado em tempo real e prêmio em fichas virtuais. Mínimo de{" "}
          {faixas?.min_jogadores_reais ?? 2} jogadores reais para valer fichas.
        </p>
      </div>

      <Cartao className="flex flex-col gap-4">
        <h2 className="text-sm font-bold uppercase tracking-wide text-cyan-300">Entrar rápido</h2>
        <p className="text-xs text-slate-500">
          Escolha uma faixa — se já tiver gente esperando nela, você cai direto na sala. Se não, uma nova sala é
          criada pra você.
        </p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" data-testid="lista-espera-por-faixa">
          {faixas?.faixas_entrada.map((v) => {
            const e = esperaDaFaixa(v);
            const temGenteEsperando = (e?.jogadores_esperando ?? 0) > 0;
            return (
              <button
                key={v}
                onClick={() => entrarRapido(v)}
                disabled={entrandoRapido !== null}
                data-testid={`entrar-rapido-${v}`}
                className={`flex flex-col items-center gap-1 rounded-lg border py-3 text-center transition ${
                  temGenteEsperando
                    ? "border-emerald-400/50 bg-emerald-500/10 text-emerald-300"
                    : "border-slate-600/40 text-slate-300 hover:border-cyan-400/40"
                }`}
              >
                <span className="font-bold">R$ {v.toFixed(2)}</span>
                <span className="flex items-center gap-1 text-[11px]">
                  <Users className="h-3 w-3" /> {e?.jogadores_esperando ?? 0} esperando
                </span>
                {entrandoRapido === v && <Zap className="h-3 w-3 animate-pulse" />}
              </button>
            );
          })}
        </div>
      </Cartao>

      <Cartao className="flex flex-col gap-4">
        <h2 className="text-sm font-bold uppercase tracking-wide text-emerald-300">Criar sala específica</h2>
        <div className="grid grid-cols-4 gap-2">
          {faixas?.faixas_entrada.map((v) => (
            <button
              key={v}
              onClick={() => setFaixaSelecionada(v)}
              data-testid={`faixa-${v}`}
              className={`rounded-lg border py-3 text-center font-bold transition ${
                faixaSelecionada === v
                  ? "border-dourado-400 bg-dourado-500/15 text-dourado-300"
                  : "border-slate-600/40 text-slate-300 hover:border-emerald-400/40"
              }`}
            >
              R$ {v.toFixed(2)}
            </button>
          ))}
        </div>
        <p className="text-xs text-slate-500">
          Taxa da casa: {faixas?.taxa_casa_percentual}% · Bônus por comida: R$ {faixas?.valor_por_comida.toFixed(2)}{" "}
          (fichas virtuais) — sempre igual para todos os jogadores da sala.
        </p>
        <Botao onClick={criarSala} disabled={criando || !faixaSelecionada} data-testid="btn-criar-sala">
          Criar sala com PIN
        </Botao>
      </Cartao>

      <Cartao className="flex flex-col gap-4">
        <h2 className="text-sm font-bold uppercase tracking-wide text-cyan-300">Entrar com PIN</h2>
        <form onSubmit={entrarPorPin} className="flex gap-2">
          <Entrada
            placeholder="0000"
            value={pinDigitado}
            onChange={(e) => setPinDigitado(e.target.value.replace(/\D/g, "").slice(0, 4))}
            data-testid="input-pin-sala"
            inputMode="numeric"
            className="text-center font-mono text-lg tracking-[0.4em]"
          />
          <Botao type="submit" variante="secundaria" disabled={entrando} data-testid="btn-entrar-sala">
            Entrar
          </Botao>
        </form>
      </Cartao>

      <Selo cor="dourado" className="mx-auto" data-testid="aviso-valor-real-multiplayer">
        {faixas?.aviso}
      </Selo>

      <ChatGlobal />
    </div>
  );
}
