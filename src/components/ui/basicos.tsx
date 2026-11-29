import { type HTMLAttributes } from "react";
import { clsx } from "clsx";

export function Cartao({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={clsx("vidro rounded-xl p-4", className)} {...props} />;
}

type CorSelo = "esmeralda" | "ciano" | "dourado" | "perigo" | "neutro";

const coresSelo: Record<CorSelo, string> = {
  esmeralda: "border-esmeralda-500/40 bg-esmeralda-500/10 text-esmeralda-300",
  ciano: "border-ciano-500/40 bg-ciano-500/10 text-ciano-300",
  dourado: "border-dourado-500/40 bg-dourado-500/10 text-dourado-300",
  perigo: "border-perigo-500/40 bg-perigo-500/10 text-perigo-400",
  neutro: "border-slate-500/30 bg-slate-500/10 text-slate-300",
};

export function Selo({
  cor = "neutro",
  className,
  ...props
}: HTMLAttributes<HTMLSpanElement> & { cor?: CorSelo }) {
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider",
        coresSelo[cor],
        className
      )}
      {...props}
    />
  );
}

export function Entrada(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={clsx(
        "w-full rounded-lg border border-emerald-500/25 bg-black/40 px-4 py-2.5 text-slate-100 placeholder:text-slate-500 outline-none focus:border-emerald-400/60 focus:ring-2 focus:ring-emerald-400/20",
        props.className
      )}
    />
  );
}
