import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Gamepad2, Swords, Trophy } from "lucide-react";
import { useJogadorAtual, useCriarJogador, useLoginJogador } from "@/hooks/useJogador";
import { Botao } from "@/components/ui/Botao";
import { Cartao, Entrada } from "@/components/ui/basicos";
import { ApiError } from "@/lib/api";
import { ChatGlobal } from "@/components/layout/ChatGlobal";

export default function Home() {
  const { data: jogador, isLoading } = useJogadorAtual();
  const { criar } = useCriarJogador();
  const { entrar } = useLoginJogador();
  const navigate = useNavigate();

  const [modo, setModo] = useState<"cadastro" | "login">("cadastro");
  const [enviando, setEnviando] = useState(false);

  const [nome, setNome] = useState("");
  const [nomeCompleto, setNomeCompleto] = useState("");
  const [email, setEmail] = useState("");
  const [telefone, setTelefone] = useState("");
  const [senha, setSenha] = useState("");

  const [emailLogin, setEmailLogin] = useState("");
  const [senhaLogin, setSenhaLogin] = useState("");

  async function handleCriar(e: React.FormEvent) {
    e.preventDefault();
    if (nome.trim().length < 2 || nomeCompleto.trim().length < 3 || !email || telefone.length < 8 || senha.length < 6) {
      toast.error("Preencha todos os campos (senha com pelo menos 6 caracteres).");
      return;
    }
    setEnviando(true);
    try {
      await criar({ nome: nome.trim(), nome_completo: nomeCompleto.trim(), email, telefone, senha });
      toast.success("Cadastro criado! Peça ao administrador para creditar suas fichas virtuais.");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Não foi possível criar o cadastro.");
    } finally {
      setEnviando(false);
    }
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    try {
      await entrar({ email: emailLogin, senha: senhaLogin });
      toast.success("Bem-vindo de volta!");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "E-mail ou senha incorretos.");
    } finally {
      setEnviando(false);
    }
  }

  if (isLoading) return null;

  if (!jogador) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-6 px-4 py-12 text-center">
        <h1 className="font-display text-3xl font-black text-emerald-300">
          SNAKE<span className="text-cyan-400">BET</span> CYBERARCADE
        </h1>
        <p className="text-sm text-slate-400">
          Arena competitiva de cobrinha. Ambiente de demonstração — fichas virtuais, sem valor monetário real.
        </p>

        <div className="flex w-full rounded-lg border border-emerald-500/20 bg-black/30 p-1">
          <button
            onClick={() => setModo("cadastro")}
            data-testid="tab-cadastro"
            className={`flex-1 rounded-md py-2 text-sm font-bold uppercase ${
              modo === "cadastro" ? "bg-emerald-500/20 text-emerald-300" : "text-slate-500"
            }`}
          >
            Criar conta
          </button>
          <button
            onClick={() => setModo("login")}
            data-testid="tab-login"
            className={`flex-1 rounded-md py-2 text-sm font-bold uppercase ${
              modo === "login" ? "bg-cyan-500/20 text-cyan-300" : "text-slate-500"
            }`}
          >
            Já tenho conta
          </button>
        </div>

        {modo === "cadastro" ? (
          <Cartao className="w-full text-left">
            <form onSubmit={handleCriar} className="flex flex-col gap-3">
              <Entrada
                placeholder="Apelido exibido no jogo"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                data-testid="input-nome-jogador"
                maxLength={24}
              />
              <Entrada
                placeholder="Nome completo"
                value={nomeCompleto}
                onChange={(e) => setNomeCompleto(e.target.value)}
                data-testid="input-nome-completo"
              />
              <Entrada
                type="email"
                placeholder="E-mail"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                data-testid="input-email-cadastro"
              />
              <Entrada
                placeholder="Celular (com DDD)"
                value={telefone}
                onChange={(e) => setTelefone(e.target.value.replace(/\D/g, ""))}
                data-testid="input-telefone-cadastro"
              />
              <Entrada
                type="password"
                placeholder="Senha (mín. 6 caracteres)"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                data-testid="input-senha-cadastro"
              />
              <p className="text-[11px] text-slate-500">
                E-mail e senha servem só para recuperar seu acesso — nunca pedimos dados financeiros.
              </p>
              <Botao type="submit" disabled={enviando} data-testid="btn-criar-perfil">
                Entrar na arena
              </Botao>
            </form>
          </Cartao>
        ) : (
          <Cartao className="w-full text-left">
            <form onSubmit={handleLogin} className="flex flex-col gap-3">
              <Entrada
                type="email"
                placeholder="E-mail"
                value={emailLogin}
                onChange={(e) => setEmailLogin(e.target.value)}
                data-testid="input-email-login"
              />
              <Entrada
                type="password"
                placeholder="Senha"
                value={senhaLogin}
                onChange={(e) => setSenhaLogin(e.target.value)}
                data-testid="input-senha-login"
              />
              <Botao type="submit" variante="secundaria" disabled={enviando} data-testid="btn-login">
                Entrar
              </Botao>
            </form>
          </Cartao>
        )}

        <div className="w-full">
          <ChatGlobal />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-10">
      <div className="text-center">
        <h1 className="font-display text-2xl font-black text-emerald-300" data-testid="saudacao-jogador">
          Bem-vindo de volta, {jogador.nome}
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Saldo atual: <span className="font-bold text-dourado-400">{jogador.saldo_fichas.toFixed(2)} fichas virtuais</span>
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Cartao
          className="cursor-pointer flex-col items-center gap-3 py-8 text-center transition hover:border-emerald-400/40"
          onClick={() => navigate("/solo")}
          data-testid="card-modo-solo"
        >
          <Gamepad2 className="mx-auto h-8 w-8 text-emerald-400" />
          <h2 className="mt-2 font-bold uppercase tracking-wide">Treino Solo</h2>
          <p className="text-xs text-slate-400">Você contra 3 bots. Sem entrada, sem prêmio.</p>
        </Cartao>
        <Cartao
          className="cursor-pointer flex-col items-center gap-3 py-8 text-center transition hover:border-cyan-400/40"
          onClick={() => navigate("/multiplayer")}
          data-testid="card-modo-multiplayer"
        >
          <Swords className="mx-auto h-8 w-8 text-cyan-400" />
          <h2 className="mt-2 font-bold uppercase tracking-wide">Multiplayer</h2>
          <p className="text-xs text-slate-400">Salas com PIN, pote e prêmio em fichas virtuais.</p>
        </Cartao>
        <Cartao
          className="cursor-pointer flex-col items-center gap-3 py-8 text-center transition hover:border-dourado-400/40"
          onClick={() => navigate("/ranking")}
          data-testid="card-ranking"
        >
          <Trophy className="mx-auto h-8 w-8 text-dourado-400" />
          <h2 className="mt-2 font-bold uppercase tracking-wide">Ranking</h2>
          <p className="text-xs text-slate-400">Veja quem tem mais fichas virtuais na arena.</p>
        </Cartao>
      </div>

      <ChatGlobal />
    </div>
  );
}
