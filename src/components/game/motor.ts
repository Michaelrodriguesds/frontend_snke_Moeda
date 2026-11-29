// ────────────────────────────────────────────────────────────────
// Motor do jogo SnakeBet — Canvas HTML5, grid fixo, sem dependências.
// Baseado na lógica do protótipo original (grid 800x600 / 20px),
// reimplementado do zero para rodar 100% no cliente via requestAnimationFrame.
// ────────────────────────────────────────────────────────────────

export const GRID = 20;
export const CANVAS_W = 800;
export const CANVAS_H = 600;
export const COLS = CANVAS_W / GRID;
export const ROWS = CANVAS_H / GRID;

// Velocidade progressiva: começa devagar e vai acelerando com o tempo de partida.
export const TICK_INICIAL_MS = 220; // bem mais lento no começo
export const TICK_MINIMO_MS = 100; // velocidade máxima "normal" (sem nitro)
export const TEMPO_RAMPA_MS = 40000; // 40s até chegar na velocidade máxima
export const NITRO_TICK_MS = 62; // nitro sempre mais rápido que o teto normal
export const NITRO_DURACAO_MS = 1800;
export const NITRO_COOLDOWN_MS = 6000;

export interface Ponto {
  x: number;
  y: number;
}

export interface CobraMotor {
  id: string;
  nome: string;
  corpo: Ponto[];
  dx: number;
  dy: number;
  proximaDx: number;
  proximaDy: number;
  cor: string;
  viva: boolean;
  ehBot: boolean;
  ehJogador: boolean;
  comidasComidas: number;
  ordemMorte: number | null; // menor = morreu primeiro
  morreuEmMs: number | null; // performance.now() no momento da morte — usado só pra animar o sumiço
}

interface TextoFlutuante {
  texto: string;
  x: number;
  y: number;
  criadoEmMs: number;
  cor: string;
  duracaoMs: number;
}

const DURACAO_SUMICO_MORTE_MS = 550; // cobra morta desaparece suavemente em vez de ficar como sombra fixa
const DURACAO_TEXTO_FLUTUANTE_MS = 1600; // "Fulano morreu"
const DURACAO_TEXTO_COMIDA_MS = 700; // "+0.10" — precisa sumir rápido, só o tempo de ver

export interface ResultadoFinal {
  vivoNoFim: boolean;
  comidasComidas: number;
  posicaoFinal: number; // 1 = primeiro lugar
}

export type CallbackFim = (resultado: ResultadoFinal) => void;
export type CallbackEvento = (texto: string) => void;

const CORES_BOT = ["#00e5c7", "#ffd166", "#ff5d73", "#8bd450", "#4fc3ff"];

function pontoIgual(a: Ponto, b: Ponto) {
  return a.x === b.x && a.y === b.y;
}

function posAleatoriaLivre(cobras: CobraMotor[], margem = 2): Ponto {
  let pos: Ponto = { x: 0, y: 0 };
  let ok = false;
  let tentativas = 0;
  while (!ok && tentativas++ < 300) {
    pos = {
      x: (Math.floor(Math.random() * (COLS - margem * 2)) + margem) * GRID,
      y: (Math.floor(Math.random() * (ROWS - margem * 2)) + margem) * GRID,
    };
    ok = cobras.every((c) => !c.corpo.some((b) => pontoIgual(b, pos)));
  }
  return pos;
}

export class MotorSnake {
  private ctx: CanvasRenderingContext2D;
  private cobras: CobraMotor[] = [];
  private comida: Ponto = { x: 0, y: 0 };
  private acumulador = 0;
  private ultimoTempo = 0;
  private rafId: number | null = null;
  private rodando = false;
  private tickAtualMs = TICK_INICIAL_MS;
  private inicioPartidaMs = 0;
  private nitroAtivoAte = 0;
  private nitroDisponivelEm = 0;
  private contadorMorte = 0;
  private totalCobras = 0;
  private onFim: CallbackFim | null = null;
  private onEvento: CallbackEvento | null = null;
  private onComida: (() => void) | null = null;
  private idJogador: string;
  private terminou = false;
  private textosFlutuantes: TextoFlutuante[] = [];
  private valorPorComidaExibicao: number | null = null;

  constructor(private canvas: HTMLCanvasElement, idJogador: string) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D não suportado.");
    this.ctx = ctx;
    this.idJogador = idJogador;
    this.configurarResolucao();
  }

  private configurarResolucao() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = CANVAS_W * dpr;
    this.canvas.height = CANVAS_H * dpr;
    this.canvas.style.width = "100%";
    this.canvas.style.aspectRatio = `${CANVAS_W} / ${CANVAS_H}`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  iniciarPartida(
    nomeJogador: string,
    quantidadeBots: number,
    onFim: CallbackFim,
    onEvento?: CallbackEvento,
    onComida?: () => void,
    valorPorComidaExibicao?: number
  ) {
    this.onFim = onFim;
    this.onEvento = onEvento ?? null;
    this.onComida = onComida ?? null;
    this.valorPorComidaExibicao = valorPorComidaExibicao ?? null;
    this.terminou = false;
    this.contadorMorte = 0;
    this.textosFlutuantes = [];

    this.cobras = [];
    const jogador: CobraMotor = {
      id: this.idJogador,
      nome: nomeJogador,
      corpo: [posAleatoriaLivre(this.cobras)],
      dx: GRID,
      dy: 0,
      proximaDx: GRID,
      proximaDy: 0,
      cor: "#10e0a0",
      viva: true,
      ehBot: false,
      ehJogador: true,
      comidasComidas: 0,
      ordemMorte: null,
      morreuEmMs: null,
    };
    this.cobras.push(jogador);

    for (let i = 0; i < quantidadeBots; i++) {
      const bot: CobraMotor = {
        id: `bot-${i}`,
        nome: `Bot ${i + 1}`,
        corpo: [posAleatoriaLivre(this.cobras)],
        dx: GRID,
        dy: 0,
        proximaDx: GRID,
        proximaDy: 0,
        cor: CORES_BOT[i % CORES_BOT.length],
        viva: true,
        ehBot: true,
        ehJogador: false,
        comidasComidas: 0,
        ordemMorte: null,
        morreuEmMs: null,
      };
      this.cobras.push(bot);
    }

    this.totalCobras = this.cobras.length;
    this.comida = posAleatoriaLivre(this.cobras);
    this.acumulador = 0;
    this.ultimoTempo = performance.now();
    this.inicioPartidaMs = this.ultimoTempo;
    this.tickAtualMs = TICK_INICIAL_MS;
    this.rodando = true;
    this.loop();
  }

  /** Interpola a velocidade normal (sem nitro) entre lenta no início e rápida depois de TEMPO_RAMPA_MS. */
  private calcularTickBase(agoraMs: number): number {
    const progresso = Math.min(1, (agoraMs - this.inicioPartidaMs) / TEMPO_RAMPA_MS);
    return TICK_INICIAL_MS + (TICK_MINIMO_MS - TICK_INICIAL_MS) * progresso;
  }

  private loop = () => {
    if (!this.rodando) return;
    const agora = performance.now();
    let delta = agora - this.ultimoTempo;
    this.ultimoTempo = agora;
    // Evita salto grande após aba em segundo plano (congelamento)
    if (delta > 250) delta = this.tickAtualMs;

    const tickBase = this.calcularTickBase(agora);
    this.tickAtualMs = agora < this.nitroAtivoAte ? NITRO_TICK_MS : tickBase;

    this.acumulador += delta;
    while (this.acumulador >= this.tickAtualMs) {
      this.passo();
      this.acumulador -= this.tickAtualMs;
    }
    this.desenhar();
    this.rafId = requestAnimationFrame(this.loop);
  };

  private passo() {
    if (this.terminou) return;
    const vivos = this.cobras.filter((c) => c.viva);

    for (const c of vivos) {
      if (c.ehBot) this.decidirMovimentoBot(c);
      c.dx = c.proximaDx;
      c.dy = c.proximaDy;

      const cabeca: Ponto = {
        x: (c.corpo[0].x + c.dx + CANVAS_W) % CANVAS_W,
        y: (c.corpo[0].y + c.dy + CANVAS_H) % CANVAS_H,
      };

      const comeu = pontoIgual(cabeca, this.comida);
      c.corpo.unshift(cabeca);
      if (comeu) {
        c.comidasComidas++;
        if (c.ehJogador) {
          this.onComida?.();
          // Feedback rápido e discreto — some em menos de 1s pra não atrapalhar o jogo
          this.textosFlutuantes.push({
            texto: this.valorPorComidaExibicao != null ? `+${this.valorPorComidaExibicao.toFixed(2)}` : "+1",
            x: cabeca.x,
            y: cabeca.y,
            criadoEmMs: performance.now(),
            cor: "#ffd166",
            duracaoMs: DURACAO_TEXTO_COMIDA_MS,
          });
        }
        this.comida = posAleatoriaLivre(this.cobras);
      } else {
        c.corpo.pop();
      }
    }

    // colisões (depois que todos moveram, com corpos já atualizados)
    for (const c of vivos) {
      if (!c.viva) continue;
      const cabeca = c.corpo[0];
      let morreu = c.corpo.slice(1).some((b) => pontoIgual(b, cabeca));
      if (!morreu) {
        for (const outra of this.cobras) {
          if (outra.id === c.id || !outra.viva) continue;
          if (outra.corpo.some((b) => pontoIgual(b, cabeca))) {
            morreu = true;
            break;
          }
        }
      }
      if (morreu) {
        c.viva = false;
        c.morreuEmMs = performance.now();
        c.ordemMorte = ++this.contadorMorte;
        const rotulo = c.ehJogador ? "Você" : c.nome;
        this.onEvento?.(`💀 ${rotulo} morreu!`);
        this.textosFlutuantes.push({
          texto: `${rotulo} morreu`,
          x: cabeca.x,
          y: cabeca.y,
          criadoEmMs: c.morreuEmMs,
          cor: c.ehJogador ? "#ff5d73" : "#ffd166",
          duracaoMs: DURACAO_TEXTO_FLUTUANTE_MS,
        });
        // Quando o jogador morre, a partida NÃO encerra na hora — continua rodando
        // (os bots seguem se enfrentando) até sobrar só 1, pra dar pra assistir o final.
        // A posição/resultado do jogador já ficou gravado acima (ordemMorte) e será
        // usado no onFim quando a partida realmente terminar, lá embaixo.
      }
    }

    const aindaVivos = this.cobras.filter((c) => c.viva);
    if (aindaVivos.length <= 1 && !this.terminou) {
      this.finalizarPartida();
    }
  }

  private decidirMovimentoBot(c: CobraMotor) {
    const h = c.corpo[0];
    const dirs = [
      { dx: GRID, dy: 0 },
      { dx: -GRID, dy: 0 },
      { dx: 0, dy: GRID },
      { dx: 0, dy: -GRID },
    ];
    const seguras = dirs.filter((d) => {
      if (d.dx === -c.dx && d.dy === -c.dy) return false; // sem reversão
      const nx = (h.x + d.dx + CANVAS_W) % CANVAS_W;
      const ny = (h.y + d.dy + CANVAS_H) % CANVAS_H;
      return !this.cobras.some((outra) => outra.viva && outra.corpo.some((b) => pontoIgual(b, { x: nx, y: ny })));
    });
    if (!seguras.length) {
      c.proximaDx = c.dx;
      c.proximaDy = c.dy;
      return;
    }
    let escolha;
    if (Math.random() < 0.82) {
      seguras.sort(
        (a, b) =>
          Math.abs(h.x + a.dx - this.comida.x) +
          Math.abs(h.y + a.dy - this.comida.y) -
          (Math.abs(h.x + b.dx - this.comida.x) + Math.abs(h.y + b.dy - this.comida.y))
      );
      escolha = seguras[0];
    } else {
      escolha = seguras[Math.floor(Math.random() * seguras.length)];
    }
    c.proximaDx = escolha.dx;
    c.proximaDy = escolha.dy;
  }

  /** Quanto mais cedo morre, pior a posição: 1º lugar = último a morrer (ou sobrevivente). */
  private calcularPosicao(jogador: CobraMotor): number {
    if (jogador.viva) return 1;
    return Math.max(1, this.totalCobras - (jogador.ordemMorte ?? this.totalCobras) + 1);
  }

  private finalizarPartida() {
    if (this.terminou) return;
    this.terminou = true;
    const jogador = this.cobras.find((c) => c.ehJogador)!;
    this.onFim?.({
      vivoNoFim: jogador.viva,
      comidasComidas: jogador.comidasComidas,
      posicaoFinal: this.calcularPosicao(jogador),
    });
    this.parar();
  }

  /** Chamado pelos controles (teclado, swipe, d-pad) */
  mudarDirecao(dx: number, dy: number) {
    const jogador = this.cobras.find((c) => c.ehJogador && c.viva);
    if (!jogador) return;
    if (jogador.dx === -dx && dx !== 0) return; // sem reversão imediata
    if (jogador.dy === -dy && dy !== 0) return;
    if (dx === 0 && dy === 0) return;
    jogador.proximaDx = dx;
    jogador.proximaDy = dy;
  }

  ativarNitro(): boolean {
    const agora = performance.now();
    if (agora < this.nitroDisponivelEm) return false;
    this.nitroAtivoAte = agora + NITRO_DURACAO_MS;
    this.nitroDisponivelEm = agora + NITRO_COOLDOWN_MS;
    return true;
  }

  nitroProntoEm(): number {
    return Math.max(0, this.nitroDisponivelEm - performance.now());
  }

  /** Útil pra UI esconder os controles quando o jogador já morreu mas a partida
   * ainda está rodando (bots terminando de se enfrentar). */
  jogadorEstaVivo(): boolean {
    return this.cobras.find((c) => c.ehJogador)?.viva ?? false;
  }

  /**
   * Desistir/sair no meio da partida. Se o jogador ainda estiver vivo, conta
   * como eliminação agora mesmo (perde a aposta — mesma regra de quem morre
   * jogando). Se já tiver morrido e só estiver assistindo, só devolve o
   * resultado que já estava fixado, sem penalidade adicional.
   */
  desistir(): ResultadoFinal {
    const jogador = this.cobras.find((c) => c.ehJogador)!;
    if (jogador.viva) {
      jogador.viva = false;
      jogador.morreuEmMs = performance.now();
      jogador.ordemMorte = ++this.contadorMorte;
    }
    this.terminou = true;
    const resultado: ResultadoFinal = {
      vivoNoFim: false,
      comidasComidas: jogador.comidasComidas,
      posicaoFinal: this.calcularPosicao(jogador),
    };
    this.parar();
    return resultado;
  }

  /** 0 = velocidade inicial (lenta), 1 = velocidade máxima já atingida. */
  progressoVelocidade(): number {
    if (!this.rodando) return 0;
    return Math.min(1, (performance.now() - this.inicioPartidaMs) / TEMPO_RAMPA_MS);
  }

  getCobras(): CobraMotor[] {
    return this.cobras;
  }

  private desenhar() {
    const ctx = this.ctx;
    ctx.fillStyle = "#0a0f14";
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // grade sutil
    ctx.strokeStyle = "rgba(16, 224, 160, 0.05)";
    ctx.lineWidth = 1;
    for (let x = 0; x <= CANVAS_W; x += GRID) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, CANVAS_H);
      ctx.stroke();
    }
    for (let y = 0; y <= CANVAS_H; y += GRID) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(CANVAS_W, y);
      ctx.stroke();
    }

    // comida
    ctx.save();
    ctx.shadowColor = "#ffd166";
    ctx.shadowBlur = 12;
    ctx.fillStyle = "#ffd166";
    ctx.beginPath();
    ctx.arc(this.comida.x + GRID / 2, this.comida.y + GRID / 2, GRID / 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // cobras
    const agora = performance.now();
    for (const c of this.cobras) {
      if (!c.viva) {
        // Cobra morta: desaparece suavemente em vez de ficar como sombra fixa no tabuleiro
        const decorrido = agora - (c.morreuEmMs ?? agora);
        if (decorrido >= DURACAO_SUMICO_MORTE_MS) continue; // já sumiu de vez
        ctx.globalAlpha = Math.max(0, 1 - decorrido / DURACAO_SUMICO_MORTE_MS) * 0.6;
      } else {
        ctx.globalAlpha = 1;
      }

      c.corpo.forEach((seg, i) => {
        ctx.fillStyle = c.cor;
        if (i === 0) {
          ctx.save();
          ctx.shadowColor = c.cor;
          ctx.shadowBlur = c.ehJogador ? 14 : 8;
        }
        const pad = i === 0 ? 1 : 2;
        ctx.fillRect(seg.x + pad, seg.y + pad, GRID - pad * 2, GRID - pad * 2);
        if (i === 0) ctx.restore();
      });

      // Nome/apelido flutuando acima da cabeça — só enquanto viva
      if (c.viva) {
        const cabeca = c.corpo[0];
        ctx.save();
        ctx.font = "bold 11px sans-serif";
        ctx.textAlign = "center";
        const texto = c.ehJogador ? `${c.nome} (você)` : c.nome;
        const largura = ctx.measureText(texto).width;
        ctx.fillStyle = "rgba(0,0,0,0.55)";
        ctx.fillRect(cabeca.x + GRID / 2 - largura / 2 - 4, cabeca.y - 16, largura + 8, 13);
        ctx.fillStyle = c.ehJogador ? "#6ff5cf" : "#e6f2ee";
        ctx.fillText(texto, cabeca.x + GRID / 2, cabeca.y - 6);
        ctx.restore();
      }

      ctx.globalAlpha = 1;
    }

    // textos flutuantes ("Fulano morreu", "+0.10") — sobem e desaparecem, depois são descartados
    this.textosFlutuantes = this.textosFlutuantes.filter((t) => agora - t.criadoEmMs < t.duracaoMs);
    for (const t of this.textosFlutuantes) {
      const progresso = (agora - t.criadoEmMs) / t.duracaoMs;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - progresso);
      ctx.font = "bold 13px sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = t.cor;
      ctx.shadowColor = "#000";
      ctx.shadowBlur = 4;
      ctx.fillText(t.texto, t.x + GRID / 2, t.y - 10 - progresso * 30);
      ctx.restore();
    }
  }

  parar() {
    this.rodando = false;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.rafId = null;
  }

  destruir() {
    this.parar();
  }
}
