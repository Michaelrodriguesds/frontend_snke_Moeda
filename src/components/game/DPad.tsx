import { GRID } from "./motor";
import { ChevronUp, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";

interface Props {
  onDirecionar: (dx: number, dy: number) => void;
}

export function DPad({ onDirecionar }: Props) {
  const base =
    "flex h-11 w-11 select-none items-center justify-center rounded-md border border-emerald-500/30 bg-black/50 text-emerald-300 active:bg-emerald-500/30 active:scale-90 transition";

  function tocar(dx: number, dy: number) {
    return (e: React.TouchEvent | React.MouseEvent) => {
      e.preventDefault();
      onDirecionar(dx, dy);
    };
  }

  return (
    <div
      className="grid flex-shrink-0 grid-cols-3 grid-rows-3 gap-1"
      style={{ touchAction: "none" }}
      data-testid="dpad-mobile"
    >
      <div />
      <button className={base} data-testid="dpad-cima" onTouchStart={tocar(0, -GRID)} onClick={tocar(0, -GRID)}>
        <ChevronUp className="h-5 w-5" />
      </button>
      <div />
      <button className={base} data-testid="dpad-esquerda" onTouchStart={tocar(-GRID, 0)} onClick={tocar(-GRID, 0)}>
        <ChevronLeft className="h-5 w-5" />
      </button>
      <div className="flex items-center justify-center rounded-md border border-emerald-500/10 bg-black/20" />
      <button className={base} data-testid="dpad-direita" onTouchStart={tocar(GRID, 0)} onClick={tocar(GRID, 0)}>
        <ChevronRight className="h-5 w-5" />
      </button>
      <div />
      <button className={base} data-testid="dpad-baixo" onTouchStart={tocar(0, GRID)} onClick={tocar(0, GRID)}>
        <ChevronDown className="h-5 w-5" />
      </button>
      <div />
    </div>
  );
}
