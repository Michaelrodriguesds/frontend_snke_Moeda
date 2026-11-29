import { useState } from "react";
import { useNavigate, Navigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Wallet, History, ShoppingCart, KeyRound, LogOut, Send } from "lucide-react";
import { apiGet, apiPost, ApiError, clearPlayerToken } from "@/lib/api";
import type { ConfigPublica, SolicitacaoCompra, SolicitacaoResgate, Transacao } from "@/types";
import { useJogadorAtual } from "@/hooks/useJogador";
import { Botao } from "@/components/ui/Botao";
import { Cartao, Entrada, Selo } from "@/components/ui/basicos";

const ROTULOS_TIPO: Record<string, string> = {
  credito_admin: "Crédito do admin",
  entrada_sala: "Entrada em sala",
  premio: "Prêmio ganho",
  taxa_casa: "Taxa da casa",
  resgate_aprovado: "Resgate aprovado",
  estorno: "Estorno",
};

export default function Perfil() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data: jogador } = useJogadorAtual();
  const [valorResgate, setValorResgate] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [valorCompra, setValorCompra] = useState("");
  const [enviandoCompra, setEnviandoCompra] = useState(false);
  const [senhaAtual, setSenhaAtual] = useState("");
  const [senhaNova, setSenhaNova] = useState("");
  const [trocandoSenha, setTrocandoSenha] = useState(false);
  const [saindo, setSaindo] = useState(false);

  const { data: extrato } = useQuery({
    queryKey: ["meu-extrato"],
    queryFn: () => apiGet<Transacao[]>("/api/jogadores/eu/extrato"),
    enabled: !!jogador,
  });
  const { data: meusResgates } = useQuery({
    queryKey: ["meus-resgates"],
    queryFn: () => apiGet<SolicitacaoResgate[]>("/api/resgates/meus"),
    enabled: !!jogador,
  });
  const { data: minhasCompras } = useQuery({
    queryKey: ["minhas-compras"],
    queryFn: () => apiGet<SolicitacaoCompra[]>("/api/compras/minhas"),
    enabled: !!jogador,
  });
  const { data: config } = useQuery({
    queryKey: ["config-publica"],
    queryFn: () => apiGet<ConfigPublica>("/api/config"),
  });

  if (!jogador) return <Navigate to="/" replace />;

  const resgatePendente = meusResgates?.some((r) => r.status === "pendente");
  const semSaldo = jogador.saldo_fichas <= 0;
  const compraPendente = minhasCompras?.some((c) => c.status === "pendente");

  async function solicitarCompra(e: React.FormEvent) {
    e.preventDefault();
    const valor = parseFloat(valorCompra);
    if (!valor || valor <= 0) {
      toast.error("Digite um valor válido.");
      return;
    }
    setEnviandoCompra(true);
    try {
      await apiPost("/api/compras", { valor_desejado: valor });
      toast.success("Pedido enviado! Combine o pagamento diretamente com o administrador.");
      setValorCompra("");
      qc.invalidateQueries({ queryKey: ["minhas-compras"] });
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Erro ao solicitar compra.");
    } finally {
      setEnviandoCompra(false);
    }
  }

  async function trocarSenha(e: React.FormEvent) {
    e.preventDefault();
    if (senhaNova.length < 6) {
      toast.error("A nova senha precisa ter pelo menos 6 caracteres.");
      return;
    }
    setTrocandoSenha(true);
    try {
      await apiPost("/api/jogadores/eu/alterar-senha", { senha_atual: senhaAtual, senha_nova: senhaNova });
      toast.success("Senha alterada com sucesso.");
      setSenhaAtual("");
      setSenhaNova("");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Erro ao trocar a senha.");
    } finally {
      setTrocandoSenha(false);
    }
  }

  function sair() {
    clearPlayerToken();
    navigate("/");
  }

  async function solicitarResgate(e: React.FormEvent) {
    e.preventDefault();
    const valor = parseFloat(valorResgate);
    if (!valor || valor <= 0) {
      toast.error("Digite um valor válido.");
      return;
    }
    if (valor > (jogador?.saldo_fichas ?? 0)) {
      toast.error("Esse valor é maior que o seu saldo disponível.");
      return;
    }
    setEnviando(true);
    try {
      await apiPost("/api/resgates", { valor });
      toast.success("Solicitação de resgate enviada ao administrador.");
      setValorResgate("");
      qc.invalidateQueries({ queryKey: ["meus-resgates"] });
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Erro ao solicitar resgate.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-4 px-4 py-6">
      <Cartao className="text-center">
        <Wallet className="mx-auto h-7 w-7 text-dourado-400" />
        <p className="mt-1 text-sm text-slate-400">Saldo em fichas virtuais</p>
        <p className="font-mono text-3xl font-black text-dourado-300" data-testid="perfil-saldo">
          {jogador.saldo_fichas.toFixed(2)}
        </p>
      </Cartao>

      <Cartao>
        <h2 className="mb-2 flex items-center gap-1 text-sm font-bold uppercase tracking-wide text-cyan-300">
          <ShoppingCart className="h-4 w-4" /> Comprar fichas
        </h2>
        <p className="mb-3 text-xs text-slate-500">
          Isso só avisa o administrador que você quer fichas — o pagamento é combinado direto com
          ele (fora do app). Depois que ele confirmar, o saldo é liberado aqui. Taxa da casa:{" "}
          {config?.taxa_casa_percentual}% sobre o pote de cada partida · Bônus por comida:{" "}
          {config?.valor_por_comida.toFixed(2)} FV.
        </p>
        {compraPendente ? (
          <div className="flex flex-col gap-2">
            <Selo cor="ciano">Pedido enviado. Combine o pagamento com o administrador e aguarde a liberação.</Selo>
            {config?.telegram_contato_link && (
              <a
                href={config.telegram_contato_link}
                target="_blank"
                rel="noreferrer"
                data-testid="link-telegram-contato"
                className="flex items-center justify-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-4 py-2 text-sm font-bold text-cyan-300"
              >
                <Send className="h-4 w-4" /> Falar com o administrador no Telegram
              </a>
            )}
          </div>
        ) : (
          <form onSubmit={solicitarCompra} className="flex gap-2">
            <Entrada
              type="number"
              step="0.01"
              min="0.01"
              placeholder="Quantidade de fichas"
              value={valorCompra}
              onChange={(e) => setValorCompra(e.target.value)}
              data-testid="input-valor-compra"
            />
            <Botao type="submit" variante="secundaria" disabled={enviandoCompra} data-testid="btn-solicitar-compra">
              Pedir
            </Botao>
          </form>
        )}
      </Cartao>

      <Cartao>
        <h2 className="mb-2 text-sm font-bold uppercase tracking-wide text-emerald-300">Solicitar resgate</h2>
        <p className="mb-3 text-xs text-slate-500">
          Fictício — não gera transferência real. O administrador analisa e resolve manualmente.
        </p>
        {resgatePendente ? (
          <Selo cor="dourado">Você já tem uma solicitação pendente. Aguarde a análise.</Selo>
        ) : semSaldo ? (
          <Selo cor="neutro">Você ainda não tem fichas para resgatar.</Selo>
        ) : (
          <form onSubmit={solicitarResgate} className="flex gap-2">
            <Entrada
              type="number"
              step="0.01"
              min="0.01"
              max={jogador.saldo_fichas}
              placeholder="Valor"
              value={valorResgate}
              onChange={(e) => setValorResgate(e.target.value)}
              data-testid="input-valor-resgate"
            />
            <Botao type="submit" variante="dourada" disabled={enviando} data-testid="btn-solicitar-resgate">
              Solicitar
            </Botao>
          </form>
        )}
      </Cartao>

      <Cartao>
        <h2 className="mb-2 flex items-center gap-1 text-sm font-bold uppercase tracking-wide text-slate-300">
          <History className="h-4 w-4" /> Extrato
        </h2>
        <div className="flex flex-col gap-1.5" data-testid="lista-extrato">
          {extrato?.map((t) => (
            <div key={t.id} className="flex items-center justify-between border-b border-white/5 py-1.5 text-sm">
              <span className="text-slate-400">{ROTULOS_TIPO[t.tipo] ?? t.tipo}</span>
              <span className={`font-mono font-bold ${t.valor >= 0 ? "text-emerald-400" : "text-perigo-400"}`}>
                {t.valor >= 0 ? "+" : ""}
                {t.valor.toFixed(2)}
              </span>
            </div>
          ))}
          {extrato?.length === 0 && <p className="text-sm text-slate-500">Nenhuma movimentação ainda.</p>}
        </div>
      </Cartao>

      <Cartao>
        <h2 className="mb-2 flex items-center gap-1 text-sm font-bold uppercase tracking-wide text-slate-300">
          <KeyRound className="h-4 w-4" /> Trocar senha
        </h2>
        <form onSubmit={trocarSenha} className="flex flex-col gap-2">
          <Entrada
            type="password"
            placeholder="Senha atual"
            value={senhaAtual}
            onChange={(e) => setSenhaAtual(e.target.value)}
            data-testid="input-senha-atual"
          />
          <Entrada
            type="password"
            placeholder="Nova senha (mín. 6 caracteres)"
            value={senhaNova}
            onChange={(e) => setSenhaNova(e.target.value)}
            data-testid="input-senha-nova"
          />
          <Botao type="submit" variante="fantasma" disabled={trocandoSenha} data-testid="btn-trocar-senha">
            Salvar nova senha
          </Botao>
        </form>
      </Cartao>

      <button
        onClick={sair}
        data-testid="btn-sair-conta"
        className="mx-auto flex items-center gap-1.5 text-xs text-slate-500 hover:text-perigo-400"
      >
        <LogOut className="h-3.5 w-3.5" /> Sair desta conta
      </button>
    </div>
  );
}
