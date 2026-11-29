import { useCallback, useEffect, useRef, useState } from "react";
import { LogOut, Trophy, Zap } from "lucide-react";
import { abrirWebSocket, getPlayerToken } from "@/lib/api";
import type { CobraAoVivo, EstadoAoVivo, FimAoVivo, HelloAoVivo } from "@/types";
import { DPad } from "./DPad";

/**
 * Partida multiplayer em TEMPO REAL.
 * O servidor decide tudo (movimento, colisão, comida, vencedor). Aqui só desenhamos o
 * tabuleiro lógico COLS x ROWS — o mesmo para todo mundo — escalado para caber na tela.
 * Por isso PC e celular veem exatamente a mesma partida, com a mesma proporção 4:3.
 */

type Fase = "conectando" | "aguardando" | "contagem" | "jogando" | "fim" | "cancelada" | "erro";

interface Props {
  pin: string;
  onFechar: () => void;
}

interface Fantasma {
  corpo: [number, number][];
  cor: string;
  t0: number;
}
interface TextoFlutuante {
  x: number;
  y: number;
  texto: string;
  t0: number;
}
interface AvisoMorte {
  id: number;
  texto: string;
}

const fmt = (v: number) => v.toFixed(2).replace(".", ",");
const MAX_TENTATIVAS = 8;

export function PartidaAoVivo({ pin, onFechar }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const caixaRef = useRef<HTMLDivElement>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const estadoRef = useRef<EstadoAoVivo | null>(null);
  const helloRef = useRef<HelloAoVivo | null>(null);
  const fantasmasRef = useRef<Fantasma[]>([]);
  const textosRef = useRef<TextoFlutuante[]>([]);
  const fimRef = useRef(false);
  const avisoIdRef = useRef(0);

  const [fase, setFase] = useState<Fase>("conectando");
  const [aguardando, setAguardando] = useState({ conectados: 0, total: 0, restam: 0 });
  const [contagem, setContagem] = useState(3);
  const [hello, setHello] = useState<HelloAoVivo | null>(null);
  const [eu, setEu] = useState<CobraAoVivo | null>(null);
  const [fim, setFim] = useState<FimAoVivo | null>(null);
  const [mensagem, setMensagem] = useState("");
  const [avisos, setAvisos] = useState<AvisoMorte[]>([]);
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, []);

  // ───────────── conexão (com reconexão automática) ─────────────
  useEffect(() => {
    let fechadoPorNos = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let tentativas = 0;

    function conectar() {
      const token = getPlayerToken() ?? "";
      const ws = abrirWebSocket(`/api/ws/sala/${encodeURIComponent(pin)}?token=${encodeURIComponent(token)}`);
      wsRef.current = ws;

      ws.onopen = () => {
        tentativas = 0;
        setTentativa(0);
      };

      ws.onmessage = (ev) => {
        const msg = JSON.parse(ev.data as string) as { t: string } & Record<string, unknown>;
        switch (msg.t) {
          case "hello": {
            const h = msg as unknown as HelloAoVivo;
            helloRef.current = h;
            setHello(h);
            break;
          }
          case "aguardando":
            setFase("aguardando");
            setAguardando({
              conectados: msg.conectados as number,
              total: msg.total as number,
              restam: msg.restam_s as number,
            });
            break;
          case "contagem": {
            const e = msg as unknown as EstadoAoVivo;
            estadoRef.current = e;
            setContagem(e.n ?? 0);
            setFase("contagem");
            break;
          }
          case "estado":
            receberEstado(msg as unknown as EstadoAoVivo);
            setFase("jogando");
            break;
          case "fim": {
            const f = msg as unknown as FimAoVivo;
            fimRef.current = true;
            receberEstado(f as unknown as EstadoAoVivo);
            setFim(f);
            setFase("fim");
            break;
          }
          case "cancelada":
            fimRef.current = true;
            setMensagem(String(msg.motivo ?? "Partida cancelada. Entradas devolvidas."));
            setFase("cancelada");
            break;
          case "erro":
            fimRef.current = true;
            setMensagem(String(msg.mensagem ?? "Erro na conexão."));
            setFase("erro");
            break;
        }
      };

      ws.onclose = () => {
        if (fechadoPorNos || fimRef.current) return;
        tentativas += 1;
        setTentativa(tentativas);
        if (tentativas > MAX_TENTATIVAS) {
          setMensagem("Conexão perdida. Se a partida ainda estiver rolando, volte para a sala.");
          setFase("erro");
          return;
        }
        timer = setTimeout(conectar, Math.min(1000 * tentativas, 3000));
      };
    }

    function receberEstado(e: EstadoAoVivo) {
      const anterior = estadoRef.current;
      const agora = performance.now();
      const voce = helloRef.current?.voce;
      const valor = helloRef.current?.valor_por_comida ?? 0;

      if (anterior) {
        for (const c of e.cobras) {
          const antes = anterior.cobras.find((x) => x.id === c.id);
          if (antes && antes.viva && !c.viva && antes.corpo.length > 0) {
            fantasmasRef.current.push({ corpo: antes.corpo, cor: antes.cor, t0: agora });
          }
        }
      }
      for (const ev of e.eventos) {
        if (ev.t === "comeu" && ev.id === voce) {
          textosRef.current.push({ x: ev.x, y: ev.y, texto: `+${fmt(valor)}`, t0: agora });
        }
        if (ev.t === "morreu") {
          const quem = ev.id === voce ? "Você" : ev.nome ?? "Alguém";
          const texto =
            ev.motivo === "desistiu" || ev.motivo === "desconectou" ? `${quem} saiu da partida` : `${quem} morreu`;
          const id = ++avisoIdRef.current;
          setAvisos((a) => [...a.slice(-3), { id, texto }]);
          setTimeout(() => setAvisos((a) => a.filter((x) => x.id !== id)), 4500);
        }
      }
      estadoRef.current = e;
      setEu(e.cobras.find((c) => c.id === voce) ?? null);
    }

    conectar();
    return () => {
      fechadoPorNos = true;
      if (timer) clearTimeout(timer);
      wsRef.current?.close();
    };
  }, [pin]);

  // ───────────── envio de comandos ─────────────
  const enviar = useCallback((obj: Record<string, unknown>) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(obj));
  }, []);

  const direcionar = useCallback(
    (dx: number, dy: number) => enviar({ t: "dir", dx: Math.sign(dx), dy: Math.sign(dy) }),
    [enviar]
  );
  const nitro = useCallback(() => enviar({ t: "nitro" }), [enviar]);

  function desistir() {
    if (eu?.viva) {
      const ok = window.confirm(
        "Sair agora conta como derrota — você perde a ficha apostada nesta rodada. Tem certeza?"
      );
      if (!ok) return;
      enviar({ t: "desistir" });
    }
  }

  // teclado
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const mapa: Record<string, [number, number]> = {
        ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
        w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
        W: [0, -1], S: [0, 1], A: [-1, 0], D: [1, 0],
      };
      const dir = mapa[e.key];
      if (dir) {
        e.preventDefault();
        direcionar(dir[0], dir[1]);
      } else if (e.key === " ") {
        e.preventDefault();
        nitro();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [direcionar, nitro]);

  // swipe no canvas
  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    let sx = 0;
    let sy = 0;
    const onStart = (e: TouchEvent) => {
      sx = e.touches[0].clientX;
      sy = e.touches[0].clientY;
    };
    const onMove = (e: TouchEvent) => e.preventDefault();
    const onEnd = (e: TouchEvent) => {
      const dx = e.changedTouches[0].clientX - sx;
      const dy = e.changedTouches[0].clientY - sy;
      if (Math.hypot(dx, dy) < 24) return;
      if (Math.abs(dx) > Math.abs(dy)) direcionar(dx > 0 ? 1 : -1, 0);
      else direcionar(0, dy > 0 ? 1 : -1);
    };
    el.addEventListener("touchstart", onStart, { passive: true });
    el.addEventListener("touchmove", onMove, { passive: false });
    el.addEventListener("touchend", onEnd, { passive: true });
    return () => {
      el.removeEventListener("touchstart", onStart);
      el.removeEventListener("touchmove", onMove);
      el.removeEventListener("touchend", onEnd);
    };
  }, [direcionar]);

  // ───────────── desenho ─────────────
  useEffect(() => {
    const canvas = canvasRef.current;
    const caixa = caixaRef.current;
    if (!canvas || !caixa) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let largura = 0;
    function ajustar() {
      const h = helloRef.current;
      const cols = h?.cols ?? 40;
      const rows = h?.rows ?? 30;
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      largura = caixa!.clientWidth;
      const altura = Math.round((largura * rows) / cols);
      canvas!.style.height = `${altura}px`;
      canvas!.width = Math.round(largura * dpr);
      canvas!.height = Math.round(altura * dpr);
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    ajustar();
    const ro = new ResizeObserver(ajustar);
    ro.observe(caixa);

    let raf = 0;
    function desenhar() {
      raf = requestAnimationFrame(desenhar);
      const h = helloRef.current;
      const cols = h?.cols ?? 40;
      const rows = h?.rows ?? 30;
      const cs = largura / cols;
      const alt = cs * rows;
      const agora = performance.now();
      const c = ctx!;

      c.fillStyle = "#0a1016";
      c.fillRect(0, 0, largura, alt);
      c.strokeStyle = "rgba(34,229,255,0.05)";
      c.lineWidth = 1;
      c.beginPath();
      for (let x = 0; x <= cols; x++) {
        c.moveTo(x * cs, 0);
        c.lineTo(x * cs, alt);
      }
      for (let y = 0; y <= rows; y++) {
        c.moveTo(0, y * cs);
        c.lineTo(largura, y * cs);
      }
      c.stroke();

      const est = estadoRef.current;
      if (!est) return;

      // comida
      const pulso = 0.8 + 0.2 * Math.sin(agora / 180);
      for (const [fx, fy] of est.comidas) {
        c.shadowColor = "#ffc83d";
        c.shadowBlur = cs * 0.9;
        c.fillStyle = "#ffc83d";
        c.beginPath();
        c.arc((fx + 0.5) * cs, (fy + 0.5) * cs, cs * 0.36 * pulso, 0, Math.PI * 2);
        c.fill();
      }
      c.shadowBlur = 0;

      // cobras que acabaram de morrer (somem suavemente)
      fantasmasRef.current = fantasmasRef.current.filter((f) => agora - f.t0 < 800);
      for (const f of fantasmasRef.current) {
        c.globalAlpha = Math.max(0, 0.5 * (1 - (agora - f.t0) / 800));
        c.fillStyle = f.cor;
        for (const [sx, sy] of f.corpo) c.fillRect(sx * cs + 1, sy * cs + 1, cs - 2, cs - 2);
      }
      c.globalAlpha = 1;

      // cobras vivas
      const voce = h?.voce;
      for (const cobra of est.cobras) {
        if (!cobra.viva || cobra.corpo.length === 0) continue;
        const ehEu = cobra.id === voce;
        c.fillStyle = cobra.cor;
        c.globalAlpha = cobra.bot ? 0.75 : 1;
        if (cobra.nitro_on) {
          c.shadowColor = cobra.cor;
          c.shadowBlur = cs * 1.2;
        }
        cobra.corpo.forEach(([sx, sy], i) => {
          const pad = i === 0 ? 0.5 : 1.5;
          c.fillRect(sx * cs + pad, sy * cs + pad, cs - pad * 2, cs - pad * 2);
        });
        c.shadowBlur = 0;
        c.globalAlpha = 1;
        const [hx, hy] = cobra.corpo[0];
        if (ehEu) {
          c.strokeStyle = "#ffffff";
          c.lineWidth = Math.max(1.5, cs * 0.12);
          c.strokeRect(hx * cs + 1, hy * cs + 1, cs - 2, cs - 2);
        }
        // olhos
        c.fillStyle = "#06130d";
        const o = cs * 0.14;
        c.fillRect(hx * cs + cs * 0.28, hy * cs + cs * 0.3, o * 1.4, o * 1.4);
        c.fillRect(hx * cs + cs * 0.58, hy * cs + cs * 0.3, o * 1.4, o * 1.4);

        // nome acima da cabeça
        c.font = `700 ${Math.max(10, cs * 0.62)}px ui-monospace, monospace`;
        c.textAlign = "center";
        c.textBaseline = "bottom";
        const ny = hy === 0 ? (hy + 1) * cs + cs * 0.7 : hy * cs - 2;
        c.lineWidth = 3;
        c.strokeStyle = "rgba(0,0,0,0.85)";
        c.strokeText(cobra.nome, (hx + 0.5) * cs, ny);
        c.fillStyle = ehEu ? "#ffffff" : cobra.cor;
        c.fillText(cobra.nome, (hx + 0.5) * cs, ny);
      }

      // "+0,10" flutuante
      textosRef.current = textosRef.current.filter((t) => agora - t.t0 < 1500);
      for (const t of textosRef.current) {
        const p = (agora - t.t0) / 1500;
        c.globalAlpha = 1 - p;
        c.font = `800 ${Math.max(13, cs * 0.9)}px ui-monospace, monospace`;
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.lineWidth = 3;
        c.strokeStyle = "rgba(0,0,0,0.85)";
        const ty = (t.y + 0.5) * cs - p * cs * 2.2;
        c.strokeText(t.texto, (t.x + 0.5) * cs, ty);
        c.fillStyle = "#ffd75e";
        c.fillText(t.texto, (t.x + 0.5) * cs, ty);
      }
      c.globalAlpha = 1;
    }
    raf = requestAnimationFrame(desenhar);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [hello]);

  // ───────────── HUD ─────────────
  const valorPorComida = hello?.valor_por_comida ?? 0;
  const pote = hello?.pote ?? 0;
  const taxaPct = hello?.taxa_percentual ?? 10;
  const base = Math.round(pote * (100 - taxaPct)) / 100;
  const minhasComidas = eu?.comidas ?? 0;
  const premioAtual = Math.min(base + minhasComidas * valorPorComida, pote);
  const vivo = !!eu?.viva;
  const jogando = fase === "jogando" || fase === "contagem";
  const euVenci = fim?.vencedor_id === hello?.voce;
  const nitroCd = eu?.nitro_cd ?? 0;

  return (
    <div className="flex w-full flex-col items-center gap-3" data-testid="partida-ao-vivo">
      <div className="flex w-full items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-black/40 px-3 py-1.5">
          <span className="text-[10px] uppercase tracking-widest text-emerald-400/70">Comidas</span>
          <span className="font-mono text-lg font-bold text-emerald-300" data-testid="hud-comidas">
            {minhasComidas}
          </span>
        </div>
        <div
          className="flex items-center gap-2 rounded-lg border border-dourado-500/40 bg-dourado-500/10 px-3 py-1.5"
          data-testid="hud-premio-atual"
        >
          <span className="text-[10px] uppercase tracking-widest text-dourado-400/80">Se vencer agora</span>
          <span className="font-mono text-lg font-bold text-dourado-300">{fmt(premioAtual)}</span>
        </div>
        <div
          className={`rounded-lg border px-3 py-1.5 text-[10px] uppercase tracking-widest ${
            jogando ? "animate-pulse border-red-500/40 text-red-400" : "border-slate-600/40 text-slate-400"
          }`}
          data-testid="hud-status"
        >
          {jogando ? (vivo || fase === "contagem" ? "● LIVE" : "👁 Assistindo") : fase === "fim" ? "Fim" : "…"}
        </div>
        {fase === "jogando" && vivo && (
          <button
            onClick={desistir}
            data-testid="btn-desistir"
            title="Sair agora — você perde a ficha apostada"
            className="flex-shrink-0 text-slate-600 transition hover:text-perigo-400"
          >
            <LogOut className="h-4 w-4" />
          </button>
        )}
      </div>

      {hello && (
        <p className="-mt-1 w-full text-center font-mono text-[11px] text-dourado-500/70" data-testid="hud-premio-explicacao">
          Pote {fmt(pote)} − taxa {taxaPct}% = base {fmt(base)} + {minhasComidas} × {fmt(valorPorComida)} (comida) ={" "}
          <span className="font-bold text-dourado-300">{fmt(premioAtual)}</span>
        </p>
      )}

      {/* Largura limitada pela altura da tela: o tabuleiro 4:3 + controles sempre cabem */}
      <div
        ref={caixaRef}
        className="relative overflow-hidden rounded-xl border border-emerald-500/20 bg-black/60 shadow-[0_0_40px_-10px_rgba(16,224,160,0.25)]"
        style={{ width: "min(100%, calc((100dvh - 400px) * 4 / 3))", minWidth: "260px", touchAction: "none" }}
      >
        <canvas ref={canvasRef} data-testid="canvas-jogo" className="block w-full" style={{ touchAction: "none" }} />

        <div className="pointer-events-none absolute left-2 top-2 flex flex-col gap-1" data-testid="avisos-mortes">
          {avisos.map((a) => (
            <span key={a.id} className="rounded bg-black/70 px-2 py-0.5 text-xs font-bold text-red-300">
              ☠ {a.texto}
            </span>
          ))}
        </div>

        {fase !== "jogando" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/70 px-4 text-center backdrop-blur-sm">
            {fase === "conectando" && (
              <p className="text-slate-300" data-testid="estado-conectando">
                Conectando à partida…{tentativa > 0 && ` (tentativa ${tentativa})`}
              </p>
            )}
            {fase === "aguardando" && (
              <div data-testid="estado-aguardando">
                <p className="text-lg font-black text-cyan-300">Aguardando todos conectarem</p>
                <p className="mt-1 font-mono text-2xl text-white">
                  {aguardando.conectados}/{aguardando.total}
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  A partida só começa quando todos estiverem na tela · {aguardando.restam}s
                </p>
              </div>
            )}
            {fase === "contagem" && (
              <div data-testid="estado-contagem">
                <p className="text-xs uppercase tracking-widest text-slate-400">Prepare-se</p>
                <p className="font-mono text-7xl font-black text-emerald-300">{contagem}</p>
              </div>
            )}
            {fase === "cancelada" && (
              <div data-testid="estado-cancelada">
                <p className="text-lg font-black text-cyan-300">Partida cancelada</p>
                <p className="mt-1 text-sm text-slate-300">{mensagem}</p>
              </div>
            )}
            {fase === "erro" && (
              <div data-testid="estado-erro">
                <p className="text-lg font-black text-red-300">Não foi possível jogar</p>
                <p className="mt-1 text-sm text-slate-300">{mensagem}</p>
              </div>
            )}
            {fase === "fim" && fim && (
              <div data-testid="painel-fim-partida" className="w-full max-w-sm">
                <Trophy className="mx-auto h-8 w-8 text-dourado-400" />
                <p className="mt-1 text-xl font-black text-dourado-300" data-testid="nome-vencedor">
                  {euVenci ? "Você venceu!" : `Vencedor: ${fim.vencedor_nome}`}
                </p>
                {fim.financeiro && (
                  <div className="mt-2 rounded-lg bg-black/50 p-2 text-left font-mono text-xs text-slate-300" data-testid="fim-financeiro">
                    <div className="flex justify-between"><span>Pote</span><span>{fmt(fim.financeiro.pote)}</span></div>
                    <div className="flex justify-between"><span>Taxa da casa ({fim.financeiro.taxa_percentual}%)</span><span>− {fmt(fim.financeiro.pote - fim.financeiro.premio_base)}</span></div>
                    <div className="flex justify-between"><span>Bônus de comidas</span><span>+ {fmt(fim.financeiro.bonus_comidas)}</span></div>
                    <div className="mt-1 flex justify-between border-t border-slate-600/50 pt-1 font-bold text-dourado-300"><span>Prêmio do vencedor</span><span>{fmt(fim.financeiro.premio_total)}</span></div>
                  </div>
                )}
                <ol className="mt-2 space-y-0.5 text-left text-xs text-slate-400">
                  {fim.ranking.map((r, i) => (
                    <li key={r.jogador_id}>
                      {i + 1}º {r.nome} · {r.comidas} comidas {r.viva ? "· sobreviveu" : ""}
                    </li>
                  ))}
                </ol>
              </div>
            )}
            {(fase === "fim" || fase === "cancelada" || fase === "erro") && (
              <button
                onClick={onFechar}
                data-testid="btn-voltar-sala"
                className="rounded-lg bg-gradient-to-b from-emerald-400 to-emerald-600 px-6 py-2 text-sm font-bold uppercase tracking-wide text-black transition active:scale-95"
              >
                Continuar
              </button>
            )}
          </div>
        )}
      </div>

      {fase === "jogando" && !vivo && (
        <div className="flex flex-col items-center gap-1" data-testid="aviso-assistindo">
          <p className="text-center text-xs text-slate-500">Você foi eliminado — assistindo o resto da partida…</p>
        </div>
      )}

      {fase === "jogando" && vivo && (
        <div
          className="flex w-full items-center justify-center gap-10 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
          data-testid="controles-mobile"
        >
          <DPad onDirecionar={(dx, dy) => direcionar(dx, dy)} />
          <button
            onTouchStart={(e) => {
              e.preventDefault();
              nitro();
            }}
            onClick={nitro}
            disabled={nitroCd > 0}
            data-testid="btn-nitro"
            className="flex h-16 w-16 flex-shrink-0 select-none flex-col items-center justify-center rounded-full border-2 border-cyan-400/50 bg-cyan-500/10 text-cyan-300 transition active:scale-90 disabled:opacity-30"
            style={{ touchAction: "none" }}
          >
            <Zap className="h-6 w-6" />
            <span className="text-[10px] font-bold uppercase">
              {nitroCd > 0 ? `${Math.ceil(nitroCd / 1000)}s` : "Nitro"}
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
