import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { MessageCircle, Send } from "lucide-react";
import { apiGet, apiPost, ApiError } from "@/lib/api";
import type { MensagemChatGlobal } from "@/types";
import { useJogadorAtual } from "@/hooks/useJogador";
import { Cartao, Entrada } from "@/components/ui/basicos";
import { toast } from "sonner";

const CHAVE_NOME_VISITANTE = "snakebet_nome_visitante";

export function ChatGlobal() {
  const { data: jogador } = useJogadorAtual();
  const qc = useQueryClient();
  const [texto, setTexto] = useState("");
  const [nomeVisitante, setNomeVisitante] = useState(() => localStorage.getItem(CHAVE_NOME_VISITANTE) ?? "");
  const [enviando, setEnviando] = useState(false);
  const fimRef = useRef<HTMLDivElement>(null);

  const { data: mensagens } = useQuery({
    queryKey: ["chat-global"],
    queryFn: () => apiGet<MensagemChatGlobal[]>("/api/chat"),
    refetchInterval: 3000,
  });

  useEffect(() => {
    fimRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [mensagens?.length]);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (!texto.trim()) return;
    if (!jogador && nomeVisitante.trim().length < 2) {
      toast.error("Digite um nome pra conversar como visitante.");
      return;
    }
    setEnviando(true);
    try {
      if (!jogador) localStorage.setItem(CHAVE_NOME_VISITANTE, nomeVisitante.trim());
      await apiPost("/api/chat", {
        mensagem: texto.trim(),
        nome_visitante: jogador ? undefined : nomeVisitante.trim(),
      });
      setTexto("");
      qc.invalidateQueries({ queryKey: ["chat-global"] });
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Não foi possível enviar a mensagem.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Cartao className="flex flex-col gap-3" data-testid="chat-global">
      <h2 className="flex items-center gap-1.5 text-sm font-bold uppercase tracking-wide text-cyan-300">
        <MessageCircle className="h-4 w-4" /> Chat da arena
      </h2>

      <div className="flex h-48 flex-col gap-1.5 overflow-y-auto rounded-lg bg-black/30 p-2" data-testid="lista-chat-global">
        {mensagens?.length === 0 && <p className="text-center text-xs text-slate-600">Ninguém falou nada ainda.</p>}
        {mensagens?.map((m) => (
          <p key={m.id} className="text-sm">
            <span className={`font-bold ${m.visitante ? "text-slate-400" : "text-emerald-300"}`}>
              {m.nome}
              {m.visitante && <span className="ml-1 text-[10px] font-normal text-slate-600">(visitante)</span>}:
            </span>{" "}
            <span className="text-slate-200">{m.mensagem}</span>
          </p>
        ))}
        <div ref={fimRef} />
      </div>

      <form onSubmit={enviar} className="flex flex-col gap-2 sm:flex-row">
        {!jogador && (
          <Entrada
            placeholder="Seu nome"
            value={nomeVisitante}
            onChange={(e) => setNomeVisitante(e.target.value)}
            data-testid="input-nome-visitante-chat"
            maxLength={24}
            className="sm:w-32"
          />
        )}
        <Entrada
          placeholder="Escreva algo para a sala toda..."
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          data-testid="input-mensagem-chat"
          maxLength={280}
          className="flex-1"
        />
        <button
          type="submit"
          disabled={enviando}
          data-testid="btn-enviar-chat"
          className="flex items-center justify-center gap-1 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-4 py-2 text-sm font-bold text-cyan-300 disabled:opacity-40"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </Cartao>
  );
}
