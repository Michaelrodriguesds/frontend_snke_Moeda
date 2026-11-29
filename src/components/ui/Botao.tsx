import { type ButtonHTMLAttributes, forwardRef } from "react";
import { clsx } from "clsx";

type Variante = "primaria" | "secundaria" | "perigo" | "fantasma" | "dourada";

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: Variante;
}

const estilos: Record<Variante, string> = {
  primaria:
    "bg-gradient-to-b from-esmeralda-400 to-esmeralda-600 text-black hover:brightness-110 shadow-[0_0_20px_-5px_rgba(16,224,160,0.6)]",
  secundaria:
    "bg-gradient-to-b from-ciano-400 to-ciano-500 text-black hover:brightness-110 shadow-[0_0_20px_-5px_rgba(34,211,238,0.6)]",
  perigo: "bg-gradient-to-b from-perigo-400 to-perigo-500 text-white hover:brightness-110",
  dourada: "bg-gradient-to-b from-dourado-300 to-dourado-500 text-black hover:brightness-110",
  fantasma: "border border-esmeralda-500/30 text-esmeralda-300 bg-black/30 hover:bg-esmeralda-500/10",
};

export const Botao = forwardRef<HTMLButtonElement, Props>(function Botao(
  { className, variante = "primaria", ...props },
  ref
) {
  return (
    <button
      ref={ref}
      className={clsx(
        "inline-flex items-center justify-center gap-2 rounded-lg px-5 py-2.5 font-bold uppercase tracking-wide text-sm transition active:scale-95 disabled:opacity-40 disabled:pointer-events-none",
        estilos[variante],
        className
      )}
      {...props}
    />
  );
});
