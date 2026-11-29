import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiPost, getPlayerToken, setPlayerToken } from "@/lib/api";
import type { Jogador, JogadorCriar, LoginCriar } from "@/types";

export function useJogadorAtual() {
  return useQuery({
    queryKey: ["jogador-atual"],
    queryFn: () => apiGet<Jogador>("/api/jogadores/eu"),
    enabled: !!getPlayerToken(),
    retry: false,
  });
}

export function useCriarJogador() {
  const qc = useQueryClient();
  async function criar(dados: JogadorCriar) {
    const jogador = await apiPost<Jogador>("/api/jogadores", dados);
    setPlayerToken(jogador.token);
    qc.setQueryData(["jogador-atual"], jogador);
    return jogador;
  }
  return { criar };
}

export function useLoginJogador() {
  const qc = useQueryClient();
  async function entrar(dados: LoginCriar) {
    const jogador = await apiPost<Jogador>("/api/jogadores/entrar", dados);
    setPlayerToken(jogador.token);
    qc.setQueryData(["jogador-atual"], jogador);
    return jogador;
  }
  return { entrar };
}
