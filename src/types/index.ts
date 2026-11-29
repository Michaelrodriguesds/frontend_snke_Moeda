// Espelha backend/models.py — mantenha sincronizado manualmente.

export interface Jogador {
  id: string;
  nome: string;
  nome_completo: string;
  email: string;
  telefone: string;
  token: string;
  saldo_fichas: number;
  eh_admin: boolean;
  criado_em: string;
}

export interface JogadorCriar {
  nome: string;
  nome_completo: string;
  email: string;
  telefone: string;
  senha: string;
}

export interface LoginCriar {
  email: string;
  senha: string;
}

export interface AlterarSenhaCriar {
  senha_atual: string;
  senha_nova: string;
}

export interface JogadorPublico {
  id: string;
  nome: string;
  saldo_fichas: number;
  criado_em: string;
}

export interface JogadorAdmin {
  id: string;
  nome: string;
  nome_completo: string;
  email: string;
  telefone: string;
  saldo_fichas: number;
  eh_admin: boolean;
  banido: boolean;
  criado_em: string;
}

export type TipoTransacao =
  | "credito_admin"
  | "entrada_sala"
  | "premio"
  | "taxa_casa"
  | "resgate_aprovado"
  | "estorno";

export interface Transacao {
  id: string;
  jogador_id: string | null;
  tipo: TipoTransacao;
  valor: number;
  descricao: string;
  sala_pin?: string | null;
  criado_em: string;
}

export type StatusSala = "aguardando" | "em_andamento" | "finalizada";

export interface JogadorNaSala {
  jogador_id: string;
  nome: string;
  pronto: boolean;
  comidas_comidas: number;
  sobreviveu: boolean | null;
  posicao_final: number | null;
  premio_recebido: number;
}

export interface ReacaoSala {
  id: string;
  jogador_nome: string;
  emoji: string;
  criado_em: string;
}

export interface SalaPublica {
  pin: string;
  faixa_entrada: number;
  jogadores: JogadorNaSala[];
  status: StatusSala;
  pote: number;
  taxa_casa_percentual: number;
  valor_por_comida: number;
  projecao_premio: number;
  vencedor_id?: string | null;
  reacoes: ReacaoSala[];
  cancelada: boolean;
}

export interface FaixasInfo {
  faixas_entrada: number[];
  taxa_casa_percentual: number;
  valor_por_comida: number;
  min_jogadores_reais: number;
  max_jogadores_sala: number;
  aviso: string;
}

export interface ResultadoPartida {
  comidas_comidas: number;
  sobreviveu: boolean;
  posicao_final: number;
}

export type StatusResgate = "pendente" | "aprovado" | "negado";

export interface SolicitacaoResgate {
  id: string;
  jogador_id: string;
  jogador_nome: string;
  jogador_email?: string | null;
  valor: number;
  status: StatusResgate;
  criado_em: string;
  resolvido_em?: string | null;
  observacao_admin?: string | null;
}

export interface ResgateCriar {
  valor: number;
}

export interface SolicitacaoCompra {
  id: string;
  jogador_id: string;
  jogador_nome: string;
  jogador_email?: string | null;
  valor_desejado: number;
  status: StatusResgate;
  criado_em: string;
  resolvido_em?: string | null;
  observacao_admin?: string | null;
}

export interface PainelResumo {
  total_jogadores: number;
  saldo_casa: number;
  total_creditado_admin: number;
  total_taxas_arrecadadas: number;
  total_premios_pagos: number;
  total_ja_repassado: number;
  resgates_pendentes: number;
  valor_resgates_pendentes: number;
  compras_pendentes: number;
  valor_compras_pendentes: number;
}

export interface MensagemChatGlobal {
  id: string;
  nome: string;
  mensagem: string;
  visitante: boolean;
  criado_em: string;
}

export interface FaixaEspera {
  faixa_entrada: number;
  jogadores_esperando: number;
  salas_disponiveis: number;
}

export interface ConfigPublica {
  valor_por_comida: number;
  taxa_casa_percentual: number;
  aviso_ativo: boolean;
  aviso_tipo: "info" | "evento" | "manutencao";
  aviso_mensagem: string;
  telegram_contato_link: string | null;
}

export interface ConfigJogo extends ConfigPublica {
  id: string;
  atualizado_em: string;
}

// ── Tipos internos do motor do jogo (não vêm do backend) ──

export interface Ponto {
  x: number;
  y: number;
}

export interface CobraEstado {
  id: string;
  nome: string;
  corpo: Ponto[];
  dx: number;
  dy: number;
  cor: string;
  viva: boolean;
  ehBot: boolean;
  comidasComidas: number;
}

// ── Tempo real (WebSocket /api/ws/sala/{pin}) ──

export interface CobraAoVivo {
  id: string;
  nome: string;
  cor: string;
  bot: boolean;
  viva: boolean;
  comidas: number;
  corpo: [number, number][];
  nitro_cd: number;
  nitro_on: boolean;
}

export interface EventoAoVivo {
  t: "comeu" | "morreu";
  id: string;
  nome?: string;
  bot?: boolean;
  motivo?: string;
  x: number;
  y: number;
}

export interface EstadoAoVivo {
  t: "estado" | "contagem" | "fim";
  tick: number;
  t_ms: number;
  tick_ms: number;
  cobras: CobraAoVivo[];
  comidas: [number, number][];
  eventos: EventoAoVivo[];
  n?: number;
}

export interface HelloAoVivo {
  t: "hello";
  voce: string;
  pin: string;
  cols: number;
  rows: number;
  pote: number;
  faixa_entrada: number;
  taxa_percentual: number;
  valor_por_comida: number;
  nomes: Record<string, string>;
}

export interface FinanceiroFinal {
  vencedor_id: string;
  pote: number;
  taxa_percentual: number;
  premio_base: number;
  bonus_comidas: number;
  premio_total: number;
  taxa_casa: number;
}

export interface FimAoVivo extends Omit<EstadoAoVivo, "t"> {
  t: "fim";
  motivo: "ultimo_de_pe" | "tempo";
  vencedor_id: string;
  vencedor_nome: string;
  ranking: { jogador_id: string; nome: string; comidas: number; viva: boolean }[];
  financeiro: FinanceiroFinal | null;
}
