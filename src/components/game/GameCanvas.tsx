import { useEffect, useRef, useState, useCallback } from "react";
import { toast } from "sonner";
import { MotorSnake, GRID, type ResultadoFinal, type CobraMotor } from "./motor";
import { DPad } from "./DPad";
import { Zap, LogOut } from "lucide-react";

interface Props {
  nomeJogador: string;
  idJogador: string;
  quantidadeBots: number;
  onFimDePartida: (resultado: ResultadoFinal) => void;
  autoIniciar?: boolean;
  /** Quando definido, mostra o valor do prêmio somando em tempo real (modo multiplayer). */
  economia?: {
    poteBruto: number; // soma das entradas dos jogadores reais, antes de qualquer desconto
    taxaCasaPercentual: number;
    premioBaseVitoria: number; // pote já com a taxa da casa descontada
    valorPorComida: number;
    poteTotal: number; // teto de segurança — nunca mostra acima disso
  };
}

export function GameCanvas({
  nomeJogador,
  idJogador,
  quantidadeBots,
  onFimDePartida,
  autoIniciar,
  economia,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const motorRef = useRef<MotorSnake | null>(null);
  const controlesRef = useRef<HTMLDivElement>(null);
  const [emAndamento, setEmAndamento] = useState(false);
  const [comidas, setComidas] = useState(0);
  const [ranking, setRanking] = useState<CobraMotor[]>([]);
  const [nitroCooldown, setNitroCooldown] = useState(0);
  const [jogadorVivo, setJogadorVivo] = useState(true);
  const [ultimoResultado, setUltimoResultado] = useState<ResultadoFinal | null>(null);

  const finalizarComResultado = useCallback(
    (resultado: ResultadoFinal) => {
      setEmAndamento(false);
      setRanking(motorRef.current?.getCobras() ?? []);
      setUltimoResultado(resultado);
      onFimDePartida(resultado);
    },
    [onFimDePartida]
  );

  const iniciar = useCallback(() => {
    if (!canvasRef.current) return;
    if (!motorRef.current) {
      motorRef.current = new MotorSnake(canvasRef.current, idJogador);
    }
    setComidas(0);
    setJogadorVivo(true);
    setEmAndamento(true);
    motorRef.current.iniciarPartida(
      nomeJogador,
      quantidadeBots,
      finalizarComResultado,
      (texto: string) => toast.message(texto),
      () => setComidas((v) => v + 1),
      economia?.valorPorComida
    );
  }, [nomeJogador, idJogador, quantidadeBots, finalizarComResultado, economia?.valorPorComida]);

  function desistir() {
    if (!motorRef.current) return;
    if (jogadorVivo) {
      const confirmou = window.confirm(
        economia
          ? "Sair agora conta como derrota — você perde a ficha apostada nesta rodada. Tem certeza?"
          : "Sair agora encerra a partida. Tem certeza?"
      );
      if (!confirmou) return;
    }
    const resultado = motorRef.current.desistir();
    finalizarComResultado(resultado);
  }

  useEffect(() => {
    if (autoIniciar) iniciar();
    return () => motorRef.current?.destruir();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Cooldown do nitro + status "vivo" do jogador (poll leve só enquanto em jogo)
  useEffect(() => {
    if (!emAndamento) return;
    const id = setInterval(() => {
      setNitroCooldown(motorRef.current?.nitroProntoEm() ?? 0);
      setJogadorVivo(motorRef.current?.jogadorEstaVivo() ?? false);
    }, 150);
    return () => clearInterval(id);
  }, [emAndamento]);

  // Em alguns celulares (principalmente Android, pela barra de navegação do Chrome
  // ocupar mais espaço vertical) os controles podem nascer fora da área visível.
  // Rola a tela até eles automaticamente assim que a partida começa.
  useEffect(() => {
    if (emAndamento && jogadorVivo) {
      const id = setTimeout(() => {
        controlesRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
      }, 150);
      return () => clearTimeout(id);
    }
  }, [emAndamento, jogadorVivo]);

  // Teclado (WASD + setas)
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (!motorRef.current || !emAndamento) return;
      const mapa: Record<string, [number, number]> = {
        ArrowUp: [0, -GRID],
        ArrowDown: [0, GRID],
        ArrowLeft: [-GRID, 0],
        ArrowRight: [GRID, 0],
        w: [0, -GRID],
        s: [0, GRID],
        a: [-GRID, 0],
        d: [GRID, 0],
        W: [0, -GRID],
        S: [0, GRID],
        A: [-GRID, 0],
        D: [GRID, 0],
      };
      const dir = mapa[e.key];
      if (dir) {
        e.preventDefault();
        motorRef.current.mudarDirecao(dir[0], dir[1]);
      }
      if (e.key === " ") {
        e.preventDefault();
        motorRef.current.ativarNitro();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [emAndamento]);

  // Swipe dentro do canvas
  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    let sx = 0;
    let sy = 0;
    function onStart(e: TouchEvent) {
      sx = e.touches[0].clientX;
      sy = e.touches[0].clientY;
    }
    function onEnd(e: TouchEvent) {
      const dx = e.changedTouches[0].clientX - sx;
      const dy = e.changedTouches[0].clientY - sy;
      if (Math.hypot(dx, dy) < 24) return;
      if (!motorRef.current) return;
      if (Math.abs(dx) > Math.abs(dy)) {
        motorRef.current.mudarDirecao(dx > 0 ? GRID : -GRID, 0);
      } else {
        motorRef.current.mudarDirecao(0, dy > 0 ? GRID : -GRID);
      }
    }
    el.addEventListener("touchstart", onStart, { passive: true });
    el.addEventListener("touchend", onEnd, { passive: true });
    return () => {
      el.removeEventListener("touchstart", onStart);
      el.removeEventListener("touchend", onEnd);
    };
  }, []);

  return (
    <div className="flex flex-col items-center gap-4 w-full">
      <div className="w-full flex items-center justify-between px-1 gap-2">
        <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-black/40 px-3 py-1.5">
          <span className="text-xs uppercase tracking-widest text-emerald-400/70">Comidas</span>
          <span className="font-mono text-lg font-bold text-emerald-300" data-testid="hud-comidas">
            {comidas}
          </span>
        </div>

        {economia && (
          <div
            className="flex items-center gap-2 rounded-lg border border-dourado-500/40 bg-dourado-500/10 px-3 py-1.5"
            data-testid="hud-premio-atual"
          >
            <span className="text-xs uppercase tracking-widest text-dourado-400/80">Se vencer agora</span>
            <span className="font-mono text-lg font-bold text-dourado-300">
              {Math.min(economia.premioBaseVitoria + comidas * economia.valorPorComida, economia.poteTotal).toFixed(2)}
            </span>
          </div>
        )}

        <div
          className={`rounded-lg border px-3 py-1.5 text-xs uppercase tracking-widest ${
            emAndamento ? "border-red-500/40 text-red-400 animate-pulse" : "border-slate-600/40 text-slate-400"
          }`}
          data-testid="hud-status"
        >
          {emAndamento ? (jogadorVivo ? "● LIVE" : "👁 Assistindo") : "Parado"}
        </div>

        {emAndamento && jogadorVivo && (
          <button
            onClick={desistir}
            data-testid="btn-desistir"
            title={economia ? "Sair agora — você perde a ficha apostada" : "Sair da partida"}
            className="flex-shrink-0 text-slate-600 transition hover:text-perigo-400"
          >
            <LogOut className="h-4 w-4" />
          </button>
        )}
      </div>

      {emAndamento && economia && (
        <p
          className="-mt-2 w-full text-center text-[11px] text-dourado-500/70 font-mono"
          data-testid="hud-premio-explicacao"
        >
          Pote {economia.poteBruto.toFixed(2)} − taxa da casa {economia.taxaCasaPercentual}% = base{" "}
          {economia.premioBaseVitoria.toFixed(2)} + {comidas} × {economia.valorPorComida.toFixed(2)} (comida) ={" "}
          <span className="font-bold text-dourado-300">
            {Math.min(economia.premioBaseVitoria + comidas * economia.valorPorComida, economia.poteTotal).toFixed(2)}
          </span>
        </p>
      )}

      <div
        className="relative w-full rounded-xl border border-emerald-500/20 bg-black/60 overflow-hidden shadow-[0_0_40px_-10px_rgba(16,224,160,0.25)]"
        style={{ touchAction: "none" }}
      >
        <canvas ref={canvasRef} data-testid="canvas-jogo" className="block w-full" />
        {!emAndamento && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-black/70 backdrop-blur-sm">
            {ranking.length > 0 && (
              <div className="text-center" data-testid="painel-fim-partida">
                <p className="text-sm text-slate-400 mb-1">Partida encerrada</p>
                <p className="text-2xl font-black text-amber-400">{comidas} comidas coletadas</p>
                {economia && ultimoResultado && (
                  <p className="mt-2 font-mono text-lg font-black text-dourado-300" data-testid="valor-final-partida">
                    {ultimoResultado.vivoNoFim
                      ? `Se for o 1º colocado: +${Math.min(
                          economia.premioBaseVitoria + ultimoResultado.comidasComidas * economia.valorPorComida,
                          economia.poteTotal
                        ).toFixed(2)} fichas (apurando com a sala...)`
                      : "Eliminado — sem prêmio nesta rodada"}
                  </p>
                )}
              </div>
            )}
            <button
              onClick={iniciar}
              data-testid="btn-iniciar-partida"
              className="rounded-lg bg-gradient-to-b from-emerald-400 to-emerald-600 px-8 py-3 font-bold uppercase tracking-wide text-black shadow-[0_0_25px_-5px_rgba(16,224,160,0.7)] transition hover:brightness-110 active:scale-95"
            >
              {ranking.length > 0 ? "Jogar novamente" : "Iniciar partida"}
            </button>
          </div>
        )}
      </div>

      {emAndamento && !jogadorVivo && (
        <div className="flex flex-col items-center gap-2" data-testid="aviso-assistindo">
          <p className="text-center text-xs text-slate-500">Você foi eliminado — assistindo o resto da partida...</p>
          <button
            onClick={desistir}
            data-testid="btn-sair-assistindo"
            className="flex items-center gap-1.5 rounded-lg border border-slate-600/40 bg-black/30 px-4 py-2 text-sm font-semibold text-slate-300 transition hover:border-perigo-400/40 hover:text-perigo-400"
          >
            <LogOut className="h-4 w-4" /> Sair (não quero assistir)
          </button>
        </div>
      )}

      {emAndamento && jogadorVivo && (
        <div ref={controlesRef} className="flex w-full items-center justify-center gap-10 pb-2">
          <DPad onDirecionar={(dx, dy) => motorRef.current?.mudarDirecao(dx, dy)} />
          <button
            onTouchStart={(e) => {
              e.preventDefault();
              motorRef.current?.ativarNitro();
            }}
            onClick={() => motorRef.current?.ativarNitro()}
            disabled={nitroCooldown > 0}
            data-testid="btn-nitro"
            className="flex h-16 w-16 flex-shrink-0 select-none flex-col items-center justify-center rounded-full border-2 border-cyan-400/50 bg-cyan-500/10 text-cyan-300 transition active:scale-90 disabled:opacity-30"
            style={{ touchAction: "none" }}
          >
            <Zap className="h-6 w-6" />
            <span className="text-[10px] font-bold uppercase">Nitro</span>
          </button>
        </div>
      )}
    </div>
  );
}
