import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, PartyPopper, Info } from "lucide-react";
import { apiGet } from "@/lib/api";
import type { ConfigPublica } from "@/types";

const ESTILOS: Record<ConfigPublica["aviso_tipo"], { cor: string; Icone: typeof Info }> = {
  info: { cor: "border-cyan-500/30 bg-cyan-500/10 text-cyan-300", Icone: Info },
  evento: { cor: "border-dourado-500/30 bg-dourado-500/10 text-dourado-300", Icone: PartyPopper },
  manutencao: { cor: "border-perigo-500/30 bg-perigo-500/10 text-perigo-400", Icone: AlertTriangle },
};

export function AvisoGlobal() {
  const { data: config } = useQuery({
    queryKey: ["config-publica"],
    queryFn: () => apiGet<ConfigPublica>("/api/config"),
    refetchInterval: 30000,
  });

  if (!config?.aviso_ativo || !config.aviso_mensagem) return null;

  const { cor, Icone } = ESTILOS[config.aviso_tipo] ?? ESTILOS.info;

  return (
    <div className={`flex items-center justify-center gap-2 border-b px-4 py-2 text-center text-sm font-semibold ${cor}`} data-testid="aviso-global-banner">
      <Icone className="h-4 w-4 flex-shrink-0" />
      {config.aviso_mensagem}
    </div>
  );
}
