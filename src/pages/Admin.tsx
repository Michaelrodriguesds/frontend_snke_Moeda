import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ShieldCheck, Coins, Check, X, Mail, ShoppingCart, Ban, Megaphone } from "lucide-react";
import { apiGet, apiPost, apiPut, ApiError, getAdminToken, setAdminToken, clearAdminToken } from "@/lib/api";
import type { ConfigJogo, JogadorAdmin, PainelResumo, SolicitacaoCompra, SolicitacaoResgate } from "@/types";
import { Botao } from "@/components/ui/Botao";
import { Cartao, Entrada, Selo } from "@/components/ui/basicos";

export default function Admin() {
  const qc = useQueryClient();
  const [logado, setLogado] = useState(!!getAdminToken());
  const [emailAdmin, setEmailAdmin] = useState("");
  const [senha, setSenha] = useState("");
  const [entrando, setEntrando] = useState(false);

  const { data: resumo } = useQuery({
    queryKey: ["admin-resumo"],
    queryFn: () => apiGet<PainelResumo>("/api/admin/resumo"),
    enabled: logado,
    refetchInterval: 5000,
  });
  const { data: jogadores } = useQuery({
    queryKey: ["admin-jogadores"],
    queryFn: () => apiGet<JogadorAdmin[]>("/api/admin/jogadores"),
    enabled: logado,
  });
  const { data: resgates } = useQuery({
    queryKey: ["admin-resgates"],
    queryFn: () => apiGet<SolicitacaoResgate[]>("/api/admin/resgates"),
    enabled: logado,
    refetchInterval: 5000,
  });
  const { data: compras } = useQuery({
    queryKey: ["admin-compras"],
    queryFn: () => apiGet<SolicitacaoCompra[]>("/api/admin/compras"),
    enabled: logado,
    refetchInterval: 5000,
  });
  const { data: config } = useQuery({
    queryKey: ["admin-config"],
    queryFn: () => apiGet<ConfigJogo>("/api/admin/config"),
    enabled: logado,
  });

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setEntrando(true);
    try {
      const { token } = await apiPost<{ token: string }>("/api/admin/login", { email: emailAdmin, senha });
      setAdminToken(token);
      setLogado(true);
      toast.success("Acesso admin liberado.");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "E-mail ou senha incorretos.");
    } finally {
      setEntrando(false);
    }
  }

  function sair() {
    clearAdminToken();
    setLogado(false);
  }

  async function creditar(jogadorId: string, valor: number) {
    try {
      await apiPost("/api/admin/creditar", { jogador_id: jogadorId, valor });
      toast.success(`${valor.toFixed(2)} fichas virtuais creditadas.`);
      qc.invalidateQueries({ queryKey: ["admin-jogadores"] });
      qc.invalidateQueries({ queryKey: ["admin-resumo"] });
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Erro ao creditar.");
    }
  }

  async function resolverResgate(id: string, aprovar: boolean) {
    try {
      await apiPost(`/api/admin/resgates/${id}/resolver`, { aprovar });
      toast.success(aprovar ? "Resgate aprovado." : "Resgate negado.");
      qc.invalidateQueries({ queryKey: ["admin-resgates"] });
      qc.invalidateQueries({ queryKey: ["admin-jogadores"] });
      qc.invalidateQueries({ queryKey: ["admin-resumo"] });
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Erro ao resolver resgate.");
    }
  }

  async function resolverCompra(id: string, aprovar: boolean) {
    try {
      await apiPost(`/api/admin/compras/${id}/resolver`, { aprovar });
      toast.success(aprovar ? "Fichas liberadas para o jogador." : "Pedido de compra negado.");
      qc.invalidateQueries({ queryKey: ["admin-compras"] });
      qc.invalidateQueries({ queryKey: ["admin-jogadores"] });
      qc.invalidateQueries({ queryKey: ["admin-resumo"] });
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Erro ao resolver compra.");
    }
  }

  async function banirJogador(id: string, banir: boolean) {
    try {
      await apiPost(`/api/admin/jogadores/${id}/banir`, { banir });
      toast.success(banir ? "Jogador banido." : "Jogador reabilitado.");
      qc.invalidateQueries({ queryKey: ["admin-jogadores"] });
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Erro ao atualizar banimento.");
    }
  }

  if (!logado) {
    return (
      <div className="mx-auto flex max-w-sm flex-col items-center gap-4 px-4 py-16">
        <ShieldCheck className="h-10 w-10 text-emerald-400" />
        <h1 className="font-display text-xl font-black text-emerald-300">Painel Admin</h1>
        <Cartao className="w-full">
          <form onSubmit={login} className="flex flex-col gap-3">
            <Entrada
              type="email"
              placeholder="E-mail do administrador"
              value={emailAdmin}
              onChange={(e) => setEmailAdmin(e.target.value)}
              data-testid="input-email-admin"
            />
            <Entrada
              type="password"
              placeholder="Senha do administrador"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              data-testid="input-senha-admin"
            />
            <Botao type="submit" disabled={entrando} data-testid="btn-login-admin">
              Entrar
            </Botao>
          </form>
        </Cartao>
      </div>
    );
  }

  const resgatesPendentes = resgates?.filter((r) => r.status === "pendente") ?? [];
  const comprasPendentes = compras?.filter((c) => c.status === "pendente") ?? [];

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-xl font-black text-emerald-300">Painel Admin</h1>
        <Botao variante="fantasma" onClick={sair} data-testid="btn-sair-admin">
          Sair
        </Botao>
      </div>

      {resumo && (
        <>
          <div className="grid grid-cols-3 gap-3" data-testid="admin-resumo">
            <Cartao className="text-center">
              <p className="text-2xl font-black text-emerald-300">{resumo.total_jogadores}</p>
              <p className="text-[11px] uppercase text-slate-500">Jogadores</p>
            </Cartao>
            <Cartao className="text-center" data-testid="card-taxa-da-casa">
              <p className="text-2xl font-black text-dourado-300">{resumo.saldo_casa.toFixed(2)}</p>
              <p className="text-[11px] uppercase text-slate-500">Da casa (taxa — nunca sai)</p>
            </Cartao>
            <Cartao className="text-center">
              <p className="text-2xl font-black text-cyan-300">{resumo.total_creditado_admin.toFixed(2)}</p>
              <p className="text-[11px] uppercase text-slate-500">Total já creditado</p>
            </Cartao>
          </div>

          <Cartao className="border-dourado-500/30" data-testid="resumo-repasse">
            <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-dourado-300">
              Valores pra conferir na hora do repasse
            </h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-lg bg-black/30 p-3 text-center">
                <p className="text-xl font-black text-perigo-400" data-testid="valor-resgates-pendentes">
                  {resumo.valor_resgates_pendentes.toFixed(2)}
                </p>
                <p className="text-[11px] text-slate-500">
                  A repassar agora
                  <br />
                  ({resumo.resgates_pendentes} pedido{resumo.resgates_pendentes !== 1 ? "s" : ""} pendente
                  {resumo.resgates_pendentes !== 1 ? "s" : ""})
                </p>
              </div>
              <div className="rounded-lg bg-black/30 p-3 text-center">
                <p className="text-xl font-black text-cyan-300" data-testid="valor-compras-pendentes">
                  {resumo.valor_compras_pendentes.toFixed(2)}
                </p>
                <p className="text-[11px] text-slate-500">
                  A confirmar recebimento
                  <br />
                  ({resumo.compras_pendentes} pedido{resumo.compras_pendentes !== 1 ? "s" : ""})
                </p>
              </div>
              <div className="rounded-lg bg-black/30 p-3 text-center">
                <p className="text-xl font-black text-slate-300">{resumo.total_ja_repassado.toFixed(2)}</p>
                <p className="text-[11px] text-slate-500">Já repassado no total</p>
              </div>
              <div className="rounded-lg bg-black/30 p-3 text-center">
                <p className="text-xl font-black text-emerald-300">{resumo.total_premios_pagos.toFixed(2)}</p>
                <p className="text-[11px] text-slate-500">Prêmios pagos (saiu do próprio pote)</p>
              </div>
            </div>
            <p className="mt-3 text-[11px] text-slate-500">
              "Da casa" é o único valor que é seu de verdade (a taxa). "A repassar" é fichas virtuais que
              viram dinheiro real quando você aprova um resgate — confirme sempre o valor exato antes de
              transferir.
            </p>
          </Cartao>
        </>
      )}

      {config && <PainelConfig config={config} />}

      {comprasPendentes.length > 0 && (
        <Cartao data-testid="lista-compras-pendentes">
          <h2 className="mb-1 flex items-center gap-1 text-sm font-bold uppercase tracking-wide text-cyan-300">
            <ShoppingCart className="h-4 w-4" /> Pedidos de compra de fichas
          </h2>
          <p className="mb-3 text-xs text-slate-500">
            Confirme o pagamento combinado por fora antes de aprovar — ao aprovar, o jogador recebe
            exatamente o valor pedido em fichas virtuais; nenhum pagamento é processado por aqui.
          </p>
          <div className="flex flex-col gap-2">
            {comprasPendentes.map((c) => (
              <div key={c.id} className="flex items-center justify-between rounded-lg bg-black/30 px-3 py-2">
                <div>
                  <p className="font-semibold">{c.jogador_nome}</p>
                  <p className="font-mono text-sm text-cyan-300">{c.valor_desejado.toFixed(2)} FV desejadas</p>
                  {c.jogador_email && (
                    <a
                      href={`mailto:${c.jogador_email}?subject=Compra%20de%20fichas%20SnakeBet`}
                      className="flex items-center gap-1 text-xs text-cyan-400 hover:underline"
                    >
                      <Mail className="h-3 w-3" /> {c.jogador_email}
                    </a>
                  )}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => resolverCompra(c.id, true)}
                    data-testid={`btn-aprovar-compra-${c.id}`}
                    className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-2 text-emerald-300"
                  >
                    <Check className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => resolverCompra(c.id, false)}
                    data-testid={`btn-negar-compra-${c.id}`}
                    className="rounded-lg border border-perigo-500/40 bg-perigo-500/10 p-2 text-perigo-400"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Cartao>
      )}

      {resgatesPendentes.length > 0 && (
        <Cartao data-testid="lista-resgates-pendentes">
          <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-perigo-400">
            Solicitações de resgate pendentes
          </h2>
          <div className="flex flex-col gap-2">
            {resgatesPendentes.map((r) => (
              <div key={r.id} className="flex items-center justify-between rounded-lg bg-black/30 px-3 py-2">
                <div>
                  <p className="font-semibold">{r.jogador_nome}</p>
                  <p className="font-mono text-sm text-dourado-400">{r.valor.toFixed(2)} FV</p>
                  {r.jogador_email && (
                    <a
                      href={`mailto:${r.jogador_email}?subject=Resgate%20SnakeBet%20CyberArcade`}
                      className="flex items-center gap-1 text-xs text-cyan-400 hover:underline"
                    >
                      <Mail className="h-3 w-3" /> {r.jogador_email}
                    </a>
                  )}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => resolverResgate(r.id, true)}
                    data-testid={`btn-aprovar-resgate-${r.id}`}
                    className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-2 text-emerald-300"
                  >
                    <Check className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => resolverResgate(r.id, false)}
                    data-testid={`btn-negar-resgate-${r.id}`}
                    className="rounded-lg border border-perigo-500/40 bg-perigo-500/10 p-2 text-perigo-400"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Cartao>
      )}

      <Cartao data-testid="lista-jogadores-admin">
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-emerald-300">Jogadores e créditos</h2>
        <div className="flex flex-col gap-2">
          {jogadores?.map((j) => (
            <LinhaJogador key={j.id} jogador={j} onCreditar={creditar} onBanir={banirJogador} />
          ))}
          {jogadores?.length === 0 && <p className="text-sm text-slate-500">Nenhum jogador cadastrado ainda.</p>}
        </div>
      </Cartao>

      <Selo cor="dourado" className="mx-auto">
        Toda a economia deste painel é fictícia — não há PIX, banco ou gateway de pagamento real integrado.
      </Selo>
    </div>
  );
}

function PainelConfig({ config }: { config: ConfigJogo }) {
  const qc = useQueryClient();
  const [valorComida, setValorComida] = useState(String(config.valor_por_comida));
  const [avisoAtivo, setAvisoAtivo] = useState(config.aviso_ativo);
  const [avisoTipo, setAvisoTipo] = useState(config.aviso_tipo);
  const [avisoMensagem, setAvisoMensagem] = useState(config.aviso_mensagem);
  const [salvando, setSalvando] = useState(false);

  async function salvar() {
    const valor = parseFloat(valorComida);
    if (!valor || valor <= 0) {
      toast.error("Valor da comida inválido.");
      return;
    }
    setSalvando(true);
    try {
      await apiPut("/api/admin/config", {
        valor_por_comida: valor,
        aviso_ativo: avisoAtivo,
        aviso_tipo: avisoTipo,
        aviso_mensagem: avisoMensagem,
      });
      toast.success("Configuração atualizada.");
      qc.invalidateQueries({ queryKey: ["admin-config"] });
      qc.invalidateQueries({ queryKey: ["config-publica"] });
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Erro ao salvar configuração.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Cartao data-testid="painel-config" className="flex flex-col gap-4">
      <h2 className="flex items-center gap-1.5 text-sm font-bold uppercase tracking-wide text-dourado-300">
        <Megaphone className="h-4 w-4" /> Evento e aviso global
      </h2>

      <div>
        <label className="mb-1 block text-xs uppercase text-slate-500">
          Valor da comida (evento) — padrão 0.10, taxa da casa continua fixa em 10%
        </label>
        <Entrada
          type="number"
          step="0.01"
          min="0.01"
          max="5"
          value={valorComida}
          onChange={(e) => setValorComida(e.target.value)}
          data-testid="input-valor-comida-evento"
          className="max-w-[140px]"
        />
      </div>

      <div className="flex items-center gap-2">
        <input
          type="checkbox"
          id="aviso-ativo"
          checked={avisoAtivo}
          onChange={(e) => setAvisoAtivo(e.target.checked)}
          data-testid="checkbox-aviso-ativo"
        />
        <label htmlFor="aviso-ativo" className="text-sm">
          Mostrar aviso no topo do site para todos os jogadores
        </label>
      </div>

      {avisoAtivo && (
        <>
          <div className="flex gap-2">
            {(["info", "evento", "manutencao"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setAvisoTipo(t)}
                data-testid={`tipo-aviso-${t}`}
                className={`rounded-lg border px-3 py-1.5 text-xs font-bold uppercase ${
                  avisoTipo === t
                    ? "border-dourado-400 bg-dourado-500/15 text-dourado-300"
                    : "border-slate-600/40 text-slate-400"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
          <Entrada
            placeholder="Mensagem do aviso (ex.: Manutenção às 22h)"
            value={avisoMensagem}
            onChange={(e) => setAvisoMensagem(e.target.value)}
            data-testid="input-mensagem-aviso"
            maxLength={200}
          />
        </>
      )}

      <Botao onClick={salvar} disabled={salvando} variante="dourada" data-testid="btn-salvar-config">
        Salvar configuração
      </Botao>
    </Cartao>
  );
}

function LinhaJogador({
  jogador,
  onCreditar,
  onBanir,
}: {
  jogador: JogadorAdmin;
  onCreditar: (id: string, valor: number) => void;
  onBanir: (id: string, banir: boolean) => void;
}) {
  const [valor, setValor] = useState("");
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-black/30 px-3 py-2">
      <div>
        <p className={`font-semibold ${jogador.banido ? "text-perigo-400 line-through" : ""}`}>{jogador.nome}</p>
        <p className="font-mono text-sm text-dourado-400">{jogador.saldo_fichas.toFixed(2)} FV</p>
        {jogador.banido && <p className="text-[10px] uppercase text-perigo-400">Banido</p>}
      </div>
      <div className="flex items-center gap-2">
        <Entrada
          type="number"
          step="0.01"
          min="0"
          placeholder="Valor"
          value={valor}
          onChange={(e) => setValor(e.target.value)}
          data-testid={`input-credito-${jogador.id}`}
          className="w-24 py-1.5 text-sm"
        />
        <button
          onClick={() => {
            const v = parseFloat(valor);
            if (v > 0) {
              onCreditar(jogador.id, v);
              setValor("");
            }
          }}
          data-testid={`btn-creditar-${jogador.id}`}
          className="flex items-center gap-1 rounded-lg border border-dourado-500/40 bg-dourado-500/10 px-3 py-1.5 text-sm font-bold text-dourado-300"
        >
          <Coins className="h-4 w-4" /> Creditar
        </button>
        <button
          onClick={() => onBanir(jogador.id, !jogador.banido)}
          data-testid={`btn-banir-${jogador.id}`}
          title={jogador.banido ? "Reabilitar jogador" : "Banir jogador"}
          className={`flex items-center gap-1 rounded-lg border px-3 py-1.5 text-sm font-bold ${
            jogador.banido
              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
              : "border-perigo-500/40 bg-perigo-500/10 text-perigo-400"
          }`}
        >
          <Ban className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
